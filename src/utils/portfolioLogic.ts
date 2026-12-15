import { PortfolioCategory, PortfolioProject } from '../types/catalog';

export type PortfolioFilter = 'all' | PortfolioCategory;

export function filterPortfolioProjects(
  projects: PortfolioProject[],
  filter: PortfolioFilter
): PortfolioProject[] {
  if (filter === 'all') return projects;
  return projects.filter((project) => project.category === filter);
}

export function getAdjacentPortfolioProject(
  projects: PortfolioProject[],
  currentId: string,
  direction: 1 | -1
): PortfolioProject | null {
  if (projects.length === 0) return null;
  const idx = projects.findIndex((p) => p.id === currentId);
  if (idx === -1) return projects[0];
  const nextIdx = (idx + direction + projects.length) % projects.length;
  return projects[nextIdx];
}
