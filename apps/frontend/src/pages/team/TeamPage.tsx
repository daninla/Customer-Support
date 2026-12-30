import { AgentWorkloadTable } from '@/entities/user/AgentWorkloadTable';
import { CreateUserForm } from '@/features/create-user/CreateUserForm';
import { useAgentWorkload } from '@/services/stats.service';
import { LoadedSection } from '@/shared/ui/LoadedSection';

export function TeamPage() {
  const agentWorkload = useAgentWorkload();

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby="workload-title" className="flex min-w-0 flex-col gap-3">
        <h2 id="workload-title" className="text-base font-semibold">
          Agent workload
        </h2>
        <p className="text-muted-foreground">Open and in progress tickets per support agent.</p>
        <LoadedSection
          name="workload"
          query={agentWorkload}
          emptyText="No support agents yet."
          skeletonClassName="h-48"
        >
          {(workload) => <AgentWorkloadTable workload={workload} />}
        </LoadedSection>
      </section>
      <section aria-labelledby="create-user-title" className="flex max-w-160 flex-col gap-3">
        <h2 id="create-user-title" className="text-base font-semibold">
          Create user
        </h2>
        <CreateUserForm />
      </section>
    </div>
  );
}
