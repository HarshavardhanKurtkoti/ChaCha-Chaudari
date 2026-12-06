// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AuthPage from './AuthPage';
const mocks = vi.hoisted(() => ({ login: vi.fn(), request: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login: mocks.login, loading: false, isAuthenticated: () => false }), authRequest: mocks.request }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it('signs in and returns to chat with the unsent question', async () => {
  mocks.request.mockResolvedValue({ token: 'token', name: 'Explorer' });
  render(<MemoryRouter initialEntries={[{ pathname:'/login', state:{from:'/chat',initialPrompt:'More about the Ganga?'} }]}><Routes><Route path="/login" element={<AuthPage/>}/><Route path="/chat" element={<div>Chat destination</div>}/></Routes></MemoryRouter>);
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), {target:{value:'a@example.com'}});
  fireEvent.change(screen.getByPlaceholderText('Enter your password'), {target:{value:'password123'}});
  fireEvent.click(screen.getByRole('button',{name:'Sign in'}));
  expect(await screen.findByText('Chat destination')).toBeTruthy();
  expect(mocks.login).toHaveBeenCalledWith('token', {token:'token',name:'Explorer'});
});
it('shows server authentication errors without navigating', async () => {
  mocks.request.mockRejectedValue(new Error('Invalid credentials'));
  render(<MemoryRouter><AuthPage/></MemoryRouter>);
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), {target:{value:'a@example.com'}});
  fireEvent.change(screen.getByPlaceholderText('Enter your password'), {target:{value:'wrongpass'}});
  fireEvent.click(screen.getByRole('button',{name:'Sign in'}));
  await waitFor(()=>expect(screen.getByRole('alert').textContent).toBe('Invalid credentials'));
  expect(mocks.login).not.toHaveBeenCalled();
});
