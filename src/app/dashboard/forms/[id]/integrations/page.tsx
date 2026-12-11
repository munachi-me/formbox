import { notFound } from "next/navigation";
import { ownedForm, safeId } from "@/lib/api";
import { integrationsConfigured } from "@/lib/env";
import { deliveryStats, listDeliveries, listIntegrations } from "@/lib/integrations";
import { IntegrationsManager } from "@/components/IntegrationsManager";

export default async function IntegrationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const [integrations, deliveries, stats] = await Promise.all([
    listIntegrations(id),
    listDeliveries(id),
    deliveryStats(id),
  ]);
  return (
    <IntegrationsManager
      form={form}
      initial={integrations}
      initialDeliveries={deliveries}
      initialStats={stats}
      emailConfigured={integrationsConfigured().email}
    />
  );
}

export const metadata = { title: "Integrations" };
