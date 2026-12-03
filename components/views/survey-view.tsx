import { Checklist } from "@/components/checklist";
import { ModuleDashboard } from "@/components/module-dashboard";
import { PageHeader } from "@/components/page-header";
import { ReviewForm, ReviewList } from "@/components/reviews";
import { PlanVisitForm, VisitRow } from "@/components/visit-row";
import type { ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

export function SurveyView({ project, role }: { project: ProjectView; role: Role }) {
  const reviews = project.stageReviews.filter((review) => review.key === "survey");
  const canDelete = role === "admin" || role === "superadmin";

  return (
    <div className="view-stack">
      <PageHeader
        title="Site survey"
        subtitle={`${project.name} · ${project.visits.length} visit${project.visits.length === 1 ? "" : "s"} logged`}
      />

      <ModuleDashboard module="survey" project={project} />

      <div className="card">
        <div className="ct">Visits</div>
        {project.visits.length ? (
          <div className="visit-list">
            {project.visits.map((visit) => (
              <VisitRow
                key={visit.id}
                projectId={project.id}
                visit={visit}
                canDelete={canDelete}
              />
            ))}
          </div>
        ) : (
          <div className="empty">
            No visits yet.
          </div>
        )}
      </div>

      <PlanVisitForm projectId={project.id} id="survey-plan" />

      <Checklist project={project} kind="survey" role={role} id="survey-checklist" />

      <div className="card">
        <div className="ct">Reviews</div>
        <ReviewList reviews={reviews} />
        <ReviewForm projectId={project.id} keyName="survey" />
      </div>
    </div>
  );
}
