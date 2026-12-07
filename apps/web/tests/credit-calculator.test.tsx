import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {CreditCalculator} from '@/components/CreditCalculator';
import {estimatePhotoCredits,parsePhotoCount,singlePlanOptions} from '@/lib/credit-estimator';
import {RESTORATION_PLANS,TOOL_CREDIT_COST} from '@/lib/restoration-plans.generated';
afterEach(cleanup);
test('costs stay backend-generated and mixed counts use the documented rates',()=>{
 expect(TOOL_CREDIT_COST).toEqual({face:1,old_photo:4});
 expect(estimatePhotoCredits(6,0)).toBe(24);expect(estimatePhotoCredits(0,24)).toBe(24);expect(estimatePhotoCredits(4,8)).toBe(24);expect(estimatePhotoCredits(0,0)).toBe(0);
});
test.each(['','-1','1.5','1e3','NaN','10001','999999'])('rejects invalid count %s without silently recommending a purchase',(value)=>{expect(parsePhotoCount(value)).toBeNull();});
test('bounds are inclusive and invalid numeric callers cannot bypass validation',()=>{
 expect(parsePhotoCount('0')).toBe(0);expect(parsePhotoCount('10000')).toBe(10000);expect(estimatePhotoCredits(10000,10000)).toBe(50000);expect(()=>estimatePhotoCredits(-1,0)).toThrow(RangeError);expect(()=>estimatePhotoCredits(1.5,0)).toThrow(RangeError);
});
test('single-plan options come from current catalog, not a cheapest-combination claim',()=>{
 expect(singlePlanOptions(24).map(p=>p.name)).toEqual(['Small','Family']);expect(singlePlanOptions(25).map(p=>p.name)).toEqual(['Album','Family']);expect(singlePlanOptions(0)).toEqual([]);expect(singlePlanOptions(241)).toEqual([]);
 for(const p of singlePlanOptions(24))expect(RESTORATION_PLANS).toContainEqual(p);
});
test('calculator hydrates with an estimate and updates mixed inputs without purchasing',()=>{
 render(<CreditCalculator/>);
 expect(screen.getByTestId('estimated-credits')).toHaveTextContent('24 credits');
 fireEvent.change(screen.getByLabelText(/Old Photo Restoration photos/),{target:{value:'4'}});fireEvent.change(screen.getByLabelText(/Face Enhancer photos/),{target:{value:'8'}});
 expect(screen.getByTestId('estimated-credits')).toHaveTextContent('24 credits');expect(screen.getByRole('link',{name:'View Small'})).toHaveAttribute('href','#one-time-packs');expect(screen.getByRole('link',{name:'View Family'})).toHaveAttribute('href','#monthly-plans');
 expect(screen.getByText(/does not purchase a plan or charge your account/)).toBeInTheDocument();expect(screen.getByText(/Existing credits and your free photo are not subtracted/)).toBeInTheDocument();expect(screen.queryByRole('button')).toBeNull();
});
test('zero, invalid and beyond-single-plan states remain honest',()=>{
 render(<CreditCalculator/>);const old=screen.getByLabelText(/Old Photo Restoration photos/),face=screen.getByLabelText(/Face Enhancer photos/);
 fireEvent.change(old,{target:{value:'0'}});expect(screen.getByText('Add a photo above to compare plans.')).toBeInTheDocument();expect(screen.queryByRole('link',{name:'View Small'})).toBeNull();
 fireEvent.change(old,{target:{value:'-1'}});expect(old).toHaveAttribute('aria-invalid','true');expect(screen.queryByTestId('estimated-credits')).toBeNull();
 fireEvent.change(old,{target:{value:'10000'}});fireEvent.change(face,{target:{value:'10000'}});expect(screen.getByTestId('estimated-credits')).toHaveTextContent('50,000 credits');expect(screen.getByText(/No single plan listed covers this estimate/)).toBeInTheDocument();
});
