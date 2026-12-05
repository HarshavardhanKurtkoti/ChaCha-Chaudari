// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import Home from './Home';
import Navigation from './Navigation';
import CarouselsReco from '../components/CarouselsReco';
vi.mock('./Bot',()=>({default:()=> <div data-testid="3d-guide"/>}));
afterEach(()=>{cleanup();vi.restoreAllMocks();});
function ChatTarget(){const {state}=useLocation();return <div>{state?.initialPrompt || 'Empty chat'}</div>;}
function withRoutes(element){return render(<MemoryRouter><Routes><Route path="/" element={element}/><Route path="/chat" element={<ChatTarget/>}/></Routes></MemoryRouter>);}
describe('visitor-first experience',()=>{
 it('shows the 3D guide by default without a view toggle',async()=>{
  withRoutes(<Home/>);
  expect(await screen.findByTestId('3d-guide')).toBeTruthy();
  expect(screen.queryByRole('button',{name:/2D view|Explore in 3D/i})).toBeNull();
 });
 it('passes a typed prompt into chat without auto-sending',()=>{
  withRoutes(<Home/>);
  fireEvent.change(screen.getByRole('textbox',{name:'Your question for Chacha'}),{target:{value:'What lives in the river?'}});
  fireEvent.click(screen.getByRole('button',{name:'Continue to chat'}));
  expect(screen.getByText('What lives in the river?')).toBeTruthy();
 });
 it('shows all field notes and passes the selected question into chat',()=>{
  withRoutes(<CarouselsReco/>);
  expect(screen.getAllByRole('article')).toHaveLength(4);
  fireEvent.click(screen.getAllByRole('button',{name:'Ask about this'})[0]);
  expect(screen.getByText('Tell me about the Gangetic Dolphin and its conservation.')).toBeTruthy();
 });
 it('shows a destination map without requesting location until asked',()=>{
  const locate=vi.fn();
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:locate}});
  withRoutes(<Navigation/>);
  expect(screen.getByTitle('Map of selected location')).toBeTruthy();
  expect(locate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Use my location'}));
  expect(locate).toHaveBeenCalledTimes(1);
 });
});
