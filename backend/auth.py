import os
import jwt
import hashlib
import hmac
import secrets
import threading
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from pymongo.errors import DuplicateKeyError
from config import Config
from functools import wraps
from datetime import datetime, timedelta, timezone
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
try:  # Allow running as module or script
    from .db import users_collection, auth_state_collection  # type: ignore
except ImportError:  # pragma: no cover
    from db import users_collection, auth_state_collection  # type: ignore

load_dotenv()

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')

SECRET_KEY = os.getenv('SECRET_KEY')
if not SECRET_KEY:
    # Generate ephemeral secret key for non-production boot; tokens will invalidate across restarts
    import secrets, logging
    SECRET_KEY = secrets.token_hex(32)
    logging.getLogger(__name__).warning('SECRET_KEY not set; using ephemeral key for this session (not for production)')

ADMIN_CODE = os.getenv('ADMIN_CODE')
TOKEN_EXP_HOURS = int(os.getenv('TOKEN_EXP_HOURS', '24'))


def create_token(user: dict):
    """Create JWT including basic user claims for personalization.
    Expects dict with at least 'email'; optional 'name' and 'age'.
    """
    payload = {
        'email': user.get('email'),
        'name': user.get('name'),
        'age': user.get('age'),
        'jti': secrets.token_hex(16),
        'iat': datetime.now(tz=timezone.utc),
        'exp': datetime.now(tz=timezone.utc) + timedelta(hours=TOKEN_EXP_HOURS)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')


_state_lock = threading.Lock()


def _token_key(token):
    return "revoked:" + hashlib.sha256(token.encode()).hexdigest()


def authenticated_user(token):
    claims = jwt.decode(token, SECRET_KEY, algorithms=['HS256'], options={'require': ['exp', 'email', 'jti', 'iat']})
    if auth_state_collection.find_one({'_id': _token_key(token)}):
        raise jwt.InvalidTokenError('Session signed out')
    user = users_collection.find_one({'email': claims['email']}, {'_id': 0, 'password': 0})
    if not user:
        raise jwt.InvalidTokenError('User not found')
    return user


def token_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        header = request.headers.get('Authorization', '')
        if not header.startswith('Bearer '):
            return jsonify({'error': 'Authorization header missing'}), 401
        try:
            request.user = authenticated_user(header[7:])
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Session invalid or expired'}), 401
        return f(*args, **kwargs)
    return wrapper


def claim_guest_message():
    # A server-side quota, independent of browser storage and shared by both chat routes.
    # Use the trusted connection address; do not trust arbitrary forwarded headers.
    browser_id = request.headers.get('X-Guest-ID', '')
    identity = 'browser:' + browser_id if len(browser_id) == 36 and all(c in '0123456789abcdef-' for c in browser_id) else 'network:' + (request.remote_addr or 'unknown')
    key = 'guest:' + hmac.new(SECRET_KEY.encode(), identity.encode(), hashlib.sha256).hexdigest()
    with _state_lock:
        if auth_state_collection.find_one({'_id': key}):
            return False
        try:
            auth_state_collection.insert_one({'_id': key, 'created': datetime.now(timezone.utc)})
        except DuplicateKeyError:
            return False
    return True


@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout():
    token = request.headers['Authorization'][7:]
    auth_state_collection.update_one({'_id': _token_key(token)}, {'$set': {'revoked': True}}, upsert=True)
    return jsonify({'signed_out': True})


def admin_required(f):
    @wraps(f)
    @token_required
    def wrapper(*args, **kwargs):
        if not request.user.get('is_admin'):  # type: ignore
            return jsonify({'error': 'Admin only'}), 403
        return f(*args, **kwargs)
    return wrapper


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = str(data.get('name') or '').strip()
    email = str(data.get('email') or '').lower().strip()
    password = data.get('password', '')
    admin_code = data.get('admin_code')
    # Optional age for personalization
    age = data.get('age')

    if not name or not email or '@' not in email or not isinstance(password, str) or len(password) < 8:
        return jsonify({'error': 'Name, valid email and a password of at least 8 characters are required'}), 400

    if users_collection.find_one({'email': email}):
        return jsonify({'error': 'Email already used'}), 409

    user_doc = {
        'name': name,
        'email': email,
        'password': generate_password_hash(password),
        'is_admin': bool(ADMIN_CODE and admin_code == ADMIN_CODE),
        'created': datetime.now(timezone.utc).isoformat(),
        'age': int(age) if isinstance(age, (int, float, str)) and str(age).isdigit() else None,
    }
    try:
        users_collection.insert_one(user_doc)
    except DuplicateKeyError:
        return jsonify({'error': 'Email already used'}), 409

    token = create_token(user_doc)
    user_doc.pop('password')
    user_doc['token'] = token
    return jsonify(user_doc), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = str(data.get('email') or '').lower().strip()
    password = data.get('password', '')
    if not email or not isinstance(password, str) or not password:
        return jsonify({'error': 'Missing credentials'}), 400

    user = users_collection.find_one({'email': email})
    if not user or not user.get('password') or not check_password_hash(user['password'], password):
        return jsonify({'error': 'Invalid credentials'}), 401

    user_out = {k: v for k, v in user.items() if k not in ('_id', 'password')}
    token = create_token(user_out)
    user_out['token'] = token
    return jsonify(user_out)


@auth_bp.route('/google-login', methods=['POST'])
def google_login():
    """Verify Google identity before creating or signing into an account."""
    data = request.get_json() or {}
    google_token = data.get('googleToken')
    if not google_token:
        return jsonify({'error': 'googleToken required'}), 400
    try:
        if not Config.GOOGLE_CLIENT_ID:
            return jsonify({'error': 'Google sign-in is not configured'}), 503
        payload = id_token.verify_oauth2_token(google_token, google_requests.Request(), Config.GOOGLE_CLIENT_ID)
        if not payload.get('email_verified') or not payload.get('sub'):
            return jsonify({'error': 'Invalid Google credential'}), 401
        email = (payload.get('email') or '').lower().strip()
        name = (payload.get('name') or payload.get('given_name') or email.split('@')[0] or 'User').strip()
        if not email:
            return jsonify({'error': 'Email not present in token'}), 400
        user = users_collection.find_one({'email': email})
        if not user:
            user = {
                'name': name,
                'email': email,
                'is_admin': False,
                'created': datetime.now(timezone.utc).isoformat(),
                'age': None,
                'provider': 'google',
                'google_sub': payload['sub'],
                'picture': payload.get('picture'),
            }
            users_collection.insert_one(user)
        else:
            if not user.get('google_sub') and user.get('provider') == 'google' and not user.get('password'):
                users_collection.update_one({'email': email}, {'$set': {'google_sub': payload['sub']}})
            elif user.get('google_sub') != payload['sub']:
                return jsonify({'error': 'This email has an existing account. Sign in with your password.'}), 409
            # Ensure name is populated
            if not user.get('name') and name:
                users_collection.update_one({'email': email}, {'$set': {'name': name}})
                user['name'] = name
        user_out = {k: v for k, v in user.items() if k not in ('_id', 'password')}
        token = create_token(user_out)
        user_out['token'] = token
        return jsonify(user_out)
    except Exception as e:
        return jsonify({'error': 'Google authentication failed'}), 401


@auth_bp.route('/google-signup', methods=['POST'])
def google_signup():
    # Alias to google_login for now
    return google_login()


@auth_bp.route('/update_profile', methods=['POST'])
@token_required
def update_profile():
    try:
        data = request.get_json() or {}
        fields = {}
        name = data.get('name')
        age = data.get('age')
        if name:
            fields['name'] = str(name).strip()
            if not fields['name'] or len(fields['name']) > 100:
                return jsonify({'error': 'Name must be 1–100 characters'}), 400
        if 'age' in data and age is None:
            fields['age'] = None
        elif age is not None:
            try:
                fields['age'] = int(age)
                if not 1 <= fields['age'] <= 120:
                    raise ValueError('age out of range')
            except Exception:
                return jsonify({'error': 'age must be integer'}), 400
        if not fields:
            return jsonify({'error': 'no fields to update'}), 400
        email = request.user.get('email')  # type: ignore
        if not email:
            return jsonify({'error': 'authenticated user missing email'}), 400
        res = users_collection.update_one({'email': email}, {'$set': fields})
        if getattr(res, 'matched_count', None) == 0 and getattr(res, 'modified_count', None) == 0:
            # In in-memory mode, update_one returns no stats; try another read
            user = users_collection.find_one({'email': email}, {'_id': 0, 'password': 0})
            if not user:
                return jsonify({'error': 'user not found'}), 404
        user = users_collection.find_one({'email': email}, {'_id': 0, 'password': 0})
        # Keep the same session; personalization is read from the database.
        token = request.headers['Authorization'][7:]
        return jsonify({'updated': True, 'user': user, 'token': token})
    except Exception as e:
        import logging
        logging.getLogger(__name__).exception('update_profile failed')
        return jsonify({'error': 'update failed', 'details': str(e)}), 500


@auth_bp.route('/me', methods=['GET'])
@token_required
def me():
    return jsonify(request.user)  # type: ignore
