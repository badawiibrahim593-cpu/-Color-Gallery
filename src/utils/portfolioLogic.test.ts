import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTFOLIO_PROJECTS } from '../data/portfolio';
import {
  filterPortfolioProjects,
  getAdjacentPortfolioProject,
} from './portfolioLogic';

test('PORTFOLIO_PROJECTS contains all 5 attached showcase photographs', () => {
  assert.equal(PORTFOLIO_PROJECTS.length, 5);
  for (const project of PORTFOLIO_PROJECTS) {
    assert.ok(project.image.startsWith('/assets/aistudio/'));
    assert.ok(project.paletteHexes.length >= 3);
  }
});

test('filterPortfolioProjects filters accurately between all, interior, and exterior', () => {
  const all = filterPortfolioProjects(PORTFOLIO_PROJECTS, 'all');
  const interior = filterPortfolioProjects(PORTFOLIO_PROJECTS, 'interior');
  const exterior = filterPortfolioProjects(PORTFOLIO_PROJECTS, 'exterior');

  assert.equal(all.length, 5);
  assert.equal(interior.length, 4);
  assert.equal(exterior.length, 1);
  assert.equal(exterior[0]?.id, 'villa-facade-dusk');
});

test('getAdjacentPortfolioProject cycles forward and backward cleanly', () => {
  const first = PORTFOLIO_PROJECTS[0];
  const last = PORTFOLIO_PROJECTS[PORTFOLIO_PROJECTS.length - 1];

  assert.equal(
    getAdjacentPortfolioProject(PORTFOLIO_PROJECTS, first.id, -1)?.id,
    last.id
  );
  assert.equal(
    getAdjacentPortfolioProject(PORTFOLIO_PROJECTS, last.id, 1)?.id,
    first.id
  );
});
