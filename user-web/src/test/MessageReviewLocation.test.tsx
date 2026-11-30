import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { MessageReview } from '../../../admin-web/src/features/ai/MessageReview';
import fixture from '../../../dev-mocks/coverage-synthetic-review.json';

it.each([false, true])('keeps the confirmed rescue address when message landmark exists: %s', landmark => {
  const assessment = structuredClone(fixture.assessment.assessment);
  if (landmark) assessment.reported_facts.push({field:'location_clue',value:'near shop M',evidence_ids:['report:description'],excerpts:[]});
  render(<MessageReview assessment={assessment} report={{...fixture.original,
    location:{address:'TEST ONLY confirmed rescue address',confirmed:true}}} />);
  const location = within(screen.getByRole('region',{name:'Rescue details'})).getByText('Location').parentElement!;
  expect(location).toHaveTextContent('TEST ONLY confirmed rescue address');
  expect(within(location).queryByText('Unknown')).toBeNull();
  if (landmark) expect(location).toHaveTextContent('Citizen message: near shop M');
});

it('does not treat an unconfirmed address as the confirmed rescue location', () => {
  render(<MessageReview assessment={fixture.assessment.assessment} report={{...fixture.original,
    location:{address:'TEST ONLY unconfirmed address',confirmed:false}}} />);
  const location = within(screen.getByRole('region',{name:'Rescue details'})).getByText('Location').parentElement!;
  expect(within(location).getByText('Unknown')).toBeVisible();
  expect(location).not.toHaveTextContent('TEST ONLY unconfirmed address');
});
