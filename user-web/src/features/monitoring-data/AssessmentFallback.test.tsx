import { AssessmentPanel } from '../../../../admin-web/src/features/ai/AssessmentPanel';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AssessmentFallback } from '../../../../admin-web/src/features/ai/AssessmentFallback';
it('provides labelled form-based guidance while preserving uncertainty and original text',()=>{
 render(<AssessmentFallback report={{description:'tolong 3 ppl',people:3,emergency:'Trapped by floodwater',waterLevel:'Not sure',extraHelp:['Child']}}/>);
 expect(screen.getByRole('region',{name:'Rules-based fallback'})).toBeVisible();
 expect(screen.getByText(/beyond your training/)).toBeVisible();
 expect(screen.getByText(/children and people/)).toBeVisible();
 expect(screen.queryByText(/Cleaned message|100%/)).not.toBeInTheDocument();
});

vi.mock('../../lib/supabase',()=>({supabase:{}}));
it.each(['failed','unavailable'] as const)('normal assessment panel supplies fallback after %s without inventing cleanup',async state=>{
 const report={description:'tolong 3 ppl',people:3,emergency:'Trapped by floodwater',waterLevel:'Not sure',extraHelp:['Child']};
 render(<AssessmentPanel reference="TEST-ONLY" report={report} source={async()=>({state,error_code:'invalid_output'})}/>);
 expect(await screen.findByRole('region',{name:'Rules-based fallback'})).toBeVisible();
 expect(screen.getByText('tolong 3 ppl')).toBeInTheDocument();
 expect(screen.queryByRole('region',{name:'Cleaned message'})).not.toBeInTheDocument();
 expect(screen.getByText('0%')).toBeInTheDocument();
});
