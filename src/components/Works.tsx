import React from "react";
import { PROJECTS } from "../data/projects";
import { useI18n } from "../i18n/context";

export const Works: React.FC = () => {
  const { t } = useI18n();

  return (
    <section id="works" className="section works-page">
      <header className="works-page-header reveal">
        <h1 className="section-title works-page-title">{t.works.title}</h1>
        <p className="works-page-subtitle">{t.works.subtitle}</p>
      </header>
      <div id="featured-projects" className="featured-projects">
        {PROJECTS.map((project) => {
          const trans = t.works.projects[project.id];
          const title = trans?.title || project.title;
          const description = trans?.description || project.description;

          return (
            <a
              key={project.id}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="featured-card reveal"
            >
              <div className="featured-card-bg">
                <img src={project.image} alt={project.alt} loading="lazy" />
              </div>
              <div className="featured-card-overlay">
                <div className="featured-card-header">
                  <h3 className="featured-card-title">{title}</h3>
                  <svg className="featured-card-icon" width="18" height="18" strokeWidth="2.2">
                    <use href="#icon-arrow-out" />
                  </svg>
                </div>
                <p className="featured-card-desc">{description}</p>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
};
