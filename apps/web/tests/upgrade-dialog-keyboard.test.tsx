import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {UpgradePrompt} from '@/components/UpgradePrompt';
afterEach(cleanup);
test('upgrade dialog cycles Tab and Shift+Tab between its own controls',()=>{
 render(<UpgradePrompt onClose={()=>{}}/>);
 const first=screen.getByRole('link',{name:'Explore monthly plans'}),last=screen.getByRole('button',{name:'Keep my photo and close'});
 last.focus();fireEvent.keyDown(last,{key:'Tab'});expect(first).toHaveFocus();
 fireEvent.keyDown(first,{key:'Tab',shiftKey:true});expect(last).toHaveFocus();
});
