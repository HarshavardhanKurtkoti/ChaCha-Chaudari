/* eslint-disable react/no-unknown-property */
import { useState, useEffect, Suspense, Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import PropTypes from 'prop-types';

function ChachaModel({ isSpeaking }) {
	const gltf = useGLTF('/assets/chacha-cahaudhary/ChaCha.glb');

	// Check prefers-reduced-motion
	const [reducedMotion, setReducedMotion] = useState(false);
	useEffect(() => {
		if (typeof window === 'undefined') return;
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		setReducedMotion(mq.matches);
		const handler = (e) => setReducedMotion(e.matches);
		if (mq.addEventListener) {
			mq.addEventListener('change', handler);
			return () => mq.removeEventListener('change', handler);
		}
	}, []);

	const baseScale = 0.9;
	const speakingScale = isSpeaking && !reducedMotion ? baseScale + 0.08 : baseScale;

	return (
		<group position={[0, -2, 0]}>
			<primitive object={gltf.scene} scale={speakingScale} />
		</group>
	);
}

// Keep the rest of the experience usable if the device cannot render 3D.
function AvatarUnavailable() {
	return <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-slate-400" role="status">3D guide unavailable on this device.</div>;
}

class AvatarErrorBoundary extends Component {
	state = { failed: false };
	static getDerivedStateFromError() { return { failed: true }; }
	render() { return this.state.failed ? <AvatarUnavailable /> : this.props.children; }
}
AvatarErrorBoundary.propTypes = { children: PropTypes.node };

export function ChachaCanvas({ isSpeaking = false }) {
	const [hasWebGl, setHasWebGl] = useState(true);
	const [webGlError, setWebGlError] = useState(false);

	useEffect(() => {
		try {
			const canvas = document.createElement('canvas');
			const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
			if (!gl) setHasWebGl(false);
		} catch {
			setHasWebGl(false);
		}
	}, []);

	if (!hasWebGl || webGlError) {
		return <AvatarUnavailable />;
	}

	return (
		<div style={{ width: '100%', height: '100%', position: 'relative' }}>
			<AvatarErrorBoundary>
			<Canvas
				fallback={<AvatarUnavailable />}
				camera={{ position: [0, 2, 8], fov: 40 }}
				style={{ width: '100%', height: '100%' }}
				onCreated={({ gl }) => {
					gl.toneMappingExposure = 1.1;
				}}
				onError={() => setWebGlError(true)}
			>
				<ambientLight intensity={1.1} />
				<directionalLight position={[10, 10, 10]} intensity={1.2} />
				<Suspense fallback={null}>
					<ChachaModel isSpeaking={isSpeaking} />
				</Suspense>
				<OrbitControls enablePan={false} enableZoom={true} />
			</Canvas>
			</AvatarErrorBoundary>
		</div>
	);
}

const Bot = () => {
	const [isSpeaking] = useState(false);

	return (
		<div style={{ width: '100%', height: '100%', borderRadius: '24px', overflow: 'hidden', background: 'transparent' }}>
			<ChachaCanvas isSpeaking={isSpeaking} />
		</div>
	);
};

export default Bot;

ChachaModel.propTypes = {
	isSpeaking: PropTypes.bool,
};

ChachaCanvas.propTypes = {
	isSpeaking: PropTypes.bool,
};
