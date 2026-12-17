"use client";

import { BuildSimulator } from "@/components/build-simulator";
import { PublishBuild } from "@/components/community-build-actions";
import type { SimulatorData } from "@/lib/build-simulator";

/**
 * A server page cannot pass a render function to a client component, hence this
 * wrapper; it also keeps the simulator out of the community pages' bundles.
 */
export function BuildSimulatorWithPublishing(props: { data: SimulatorData; pageUrl: string; measuredDate: string }) {
  return <BuildSimulator {...props}>{(build) => <PublishBuild build={build} />}</BuildSimulator>;
}
