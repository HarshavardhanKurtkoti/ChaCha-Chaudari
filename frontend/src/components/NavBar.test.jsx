// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import NavBar from './NavBar';
vi.mock('hooks/useTranslation', () => ({ useTranslation: () => ({ t: key => key }) }));
vi.mock('context/AuthContext', () => ({ useAuth: () => ({ user: null, isAuthenticated: () => false }) }));
afterEach(cleanup);
function Location() { return <output>{useLocation().pathname}</output>; }
it('opens the mobile menu with all destinations and profile, then closes on navigation', () => {
  render(<MemoryRouter><NavBar/><Location/></MemoryRouter>);
  const toggle = screen.getByRole('button', { name: 'Toggle navigation menu' });
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('button', { name: /language|english/i })).toBeNull();
  fireEvent.click(toggle);
  const menu = screen.getByRole('navigation', { name: 'Mobile navigation' });
  expect(within(menu).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(['/', '/navigation', '/riverine_ecology', '/warRoom_museum', '/games', '/account']);
  fireEvent.click(within(menu).getByRole('link', { name: 'Profile / Sign in' }));
  expect(screen.getByText('/account')).toBeTruthy();
  expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Ask Chacha' }));
  expect(screen.getByText('/chat')).toBeTruthy();
});
