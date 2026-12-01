import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CaseDetails } from '../../../admin-web/src/features/ai/MessageReview';
import fixture from '../../../dev-mocks/coverage-synthetic-review.json';

it.each([false, true])('keeps only confirmed map coordinates when message landmark exists: %s', landmark => {
  const assessment = structuredClone(fixture.assessment.assessment);
  if (landmark) assessment.reported_facts.push({field:'location_clue',value:'near shop M',evidence_ids:['report:description'],excerpts:[]});
  render(<CaseDetails assessment={assessment} report={{...fixture.original,
    location:{address:'TEST ONLY confirmed rescue address',confirmed:true,point:{lat:3.041582,lng:101.442338}}}} />);
  const location = within(screen.getByRole('region',{name:'Case details'})).getByText('Location').parentElement!;
  expect(location).toHaveTextContent('Latitude: 3.041582');
  expect(location).toHaveTextContent('Longitude: 101.442338');
  expect(location).not.toHaveTextContent('TEST ONLY confirmed rescue address');
  expect(within(location).queryByText('Unknown')).toBeNull();
  expect(location).not.toHaveTextContent('near shop M');
});

it('does not treat an unconfirmed address as the confirmed rescue location', () => {
  render(<CaseDetails assessment={fixture.assessment.assessment} report={{...fixture.original,
    location:{address:'TEST ONLY unconfirmed address',confirmed:false}}} />);
  const location = within(screen.getByRole('region',{name:'Case details'})).getByText('Location').parentElement!;
  expect(within(location).getByText('Coordinates unavailable')).toBeVisible();
  expect(location).not.toHaveTextContent('TEST ONLY unconfirmed address');
});
