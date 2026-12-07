import * as React from 'react';
import {SCENARIOS,ScenarioPath} from '@/lib/scenario-content';
export function ScenarioLinks({current}:{current?:ScenarioPath}){
 return <nav className="scenario-links" aria-label="Photo restoration scenarios"><ul>{(Object.entries(SCENARIOS) as [ScenarioPath,(typeof SCENARIOS)[ScenarioPath]][]).filter(([path])=>path!==current).map(([path,p])=><li key={path}><a href={path+'/'}>{p.h1}</a><p>{p.description}</p></li>)}</ul></nav>;
}
