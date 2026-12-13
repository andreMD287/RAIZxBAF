import type { ReactNode } from "react";
import type { Campaign, CampaignEventKind } from "@/lib/campaign/types";
import { dateTime, money } from "@/lib/campaign/format";
import { CheckIcon, ExternalIcon } from "./icons";

/**
 * El recorrido del aporte de contrapartida, paso a paso. Cada paso cumplido
 * enlaza a su comprobante público, así que la explicación de cómo funciona
 * y la prueba de que pasó son la misma lista.
 */

type StepState = "done" | "current" | "pending";

interface Step {
  title: string;
  detail: ReactNode;
  state: StepState;
  /** Comprobante en la red, cuando el paso ya ocurrió. */
  receipt?: { at: string; txUrl: string };
}

const LINK =
  "inline-flex items-center gap-1 rounded-sm font-medium text-primary underline underline-offset-2 transition-colors duration-150 hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

function stepsOf(campaign: Campaign): Step[] {
  const { asset, goalAmount, matchAmount, matchDonorName, raisedAmount, status } = campaign;
  const eventOf = (kind: CampaignEventKind) => campaign.events.find((event) => event.kind === kind);

  const locked = eventOf("match_locked");
  const verified = eventOf("goal_verified");
  const released = eventOf("match_released");
  const refunded = eventOf("match_refunded");

  const isLocked = Boolean(locked) || campaign.matchLocked;
  const goalMet = raisedAmount >= goalAmount || Boolean(verified);
  const closedWithoutGoal = status === "expired" || status === "refunded";

  const steps: Step[] = [
    {
      title: "Se bloquea el aporte",
      detail: (
        <>
          {matchDonorName} deja {money(matchAmount)} {asset} en custodia: nadie los puede mover
          hasta que se cumpla la meta o venza el plazo.
        </>
      ),
      state: isLocked ? "done" : "current",
      receipt: locked,
    },
    {
      title: "La comunidad dona",
      detail: (
        <>
          Cada donación llega directo a la cuenta de la fundación. La meta es {money(goalAmount)}{" "}
          {asset}.
        </>
      ),
      state: goalMet ? "done" : isLocked && !closedWithoutGoal ? "current" : "pending",
      receipt: verified,
    },
  ];

  if (closedWithoutGoal) {
    steps.push({
      title: "El aporte vuelve al donante",
      detail: <>El plazo venció sin cumplir la meta, así que el aporte se devuelve completo.</>,
      state: status === "refunded" ? "done" : "current",
      receipt: refunded,
    });
  } else {
    steps.push({
      title: "El aporte se entrega",
      detail: (
        <>
          El sitio comprueba en la red pública que la meta se cumplió y el aporte sale de la
          custodia a la cuenta de la fundación.
        </>
      ),
      state: status === "released" ? "done" : goalMet ? "current" : "pending",
      receipt: released,
    });
  }
  return steps;
}

const MARKER: Record<StepState, string> = {
  done: "bg-palette-3 shadow-hard-sm",
  current: "step-current bg-palette-2 shadow-hard-sm",
  pending: "border-dashed bg-card text-muted-foreground",
};

export function MatchSteps({ campaign }: { campaign: Campaign }) {
  const steps = stepsOf(campaign);

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={`absolute top-12 bottom-0 left-6 -translate-x-1/2 border-l-2 border-ink ${
                step.state === "done" ? "" : "border-dashed opacity-40"
              }`}
            />
          )}
          <span
            className={`z-10 flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-ink font-display text-xl font-extrabold ${MARKER[step.state]}`}
          >
            {step.state === "done" ? <CheckIcon /> : index + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1 pt-2">
            <h3 className="font-display text-xl leading-tight font-bold">
              {step.title}
              <span className="sr-only">
                {step.state === "done" ? " (cumplido)" : step.state === "current" ? " (en curso)" : " (pendiente)"}
              </span>
            </h3>
            <p className="text-muted-foreground">{step.detail}</p>
            {step.receipt && (
              <p className="text-sm text-muted-foreground">
                {dateTime(step.receipt.at)} ·{" "}
                <a className={LINK} href={step.receipt.txUrl} target="_blank" rel="noreferrer">
                  Ver comprobante
                  <ExternalIcon />
                </a>
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
