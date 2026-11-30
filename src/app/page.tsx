import { ConnectCard } from "@/components/overview/ConnectCard";
import { LoanCard } from "@/components/overview/LoanCard";
import { OverviewHeader } from "@/components/overview/OverviewHeader";
import { ProjectsSection } from "@/components/overview/ProjectsSection";
import { ScoreCard } from "@/components/overview/ScoreCard";
import { TopProperties } from "@/components/overview/TopProperties";
import { UploadCard } from "@/components/overview/UploadCard";
import { scoreCards } from "@/lib/data";

export default function OverviewPage() {
  return (
    <div className="grid grid-cols-1 gap-5 pb-4 sm:grid-cols-2 xl:grid-cols-12">
      <OverviewHeader className="sm:col-span-2 xl:col-span-8" />
      <UploadCard className="xl:col-span-2" />
      <ConnectCard className="xl:col-span-2" />

      <ScoreCard
        title="Lead health score"
        value={scoreCards.leadHealth.value}
        note={scoreCards.leadHealth.note}
        tone="green"
        className="xl:col-span-4"
      />
      <ScoreCard
        title="Avg. days to close"
        value={scoreCards.daysToClose.value}
        note={scoreCards.daysToClose.note}
        tone="orange"
        className="xl:col-span-4"
      />
      <LoanCard className="sm:col-span-2 xl:col-span-4" />

      <ProjectsSection className="sm:col-span-2 xl:col-span-6" />
      <TopProperties className="sm:col-span-2 xl:col-span-6" />
    </div>
  );
}
