import { renderAboutPage, aboutToc } from './page-about.js';
import { renderEducationPage, educationToc } from './page-education.js';
import { renderExperiencePage, experienceToc } from './page-experience.js';
import { renderProjectsPage, projectsToc } from './page-projects.js';
import { renderProject01Page, project01Toc } from './page-project-01.js';
import { renderProject02Page, project02Toc } from './page-project-02.js';
import { renderProject03Page, project03Toc } from './page-project-03.js';
import { renderContactPage, contactToc } from './page-contact.js';

export const DETAIL_PAGES = {
  about: { render: renderAboutPage, toc: aboutToc, art: true },
  education: { render: renderEducationPage, toc: educationToc, art: true },
  experience: { render: renderExperiencePage, toc: experienceToc, art: false },
  projects: { render: renderProjectsPage, toc: projectsToc, art: false },
  'project-01': { render: renderProject01Page, toc: project01Toc, art: false },
  'project-02': { render: renderProject02Page, toc: project02Toc, art: false },
  'project-03': { render: renderProject03Page, toc: project03Toc, art: true },
  contact: { render: renderContactPage, toc: contactToc, art: true },
};
