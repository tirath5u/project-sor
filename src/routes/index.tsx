import { createFileRoute, Link } from "@tanstack/react-router";
import * as React from "react";
import {
  RotateCcw,
  Calculator,
  BookOpen,
  FileSpreadsheet,
  LayoutGrid,
  Table as TableIcon,
  GraduationCap,
} from "lucide-react";
import {
  calculateSORWithChildTerms,
  calendarGate,
  hasHistoricalActivity,
  defaultInputs,
  fmtCurrency,
  splitNeed,
  qualifyingParentPlusDenial,
  TERM_LABELS,
  TERM_ORDER,
  type SORInputs,
  type TermKey,
  type CalType,
  type ViewMode,
  type DistributionModel,
  type LoanPeriodScope,
} from "@/lib/sor";
import {
  GRADE_LABELS,
  lookupLimits,
  isGradOrProf,
  gradeGroupsForAwardYear,
  gradeLevelsForAwardYear,
  type GradeLevel,
  type Dependency,
} from "@/lib/loanLimits";
import { SCENARIOS, type Scenario } from "@/lib/scenarios";
import { normalizeV2Input, type CalculateV2Input } from "@/lib/sor-v2-contract";
import { ENGINE_VERSION, POLICY_YEAR, POLICY_SNAPSHOT_DATE } from "@/lib/sor.version";
import { Section } from "@/components/sor/Section";
import { NumberField } from "@/components/sor/NumberField";
import { ResultsPanel } from "@/components/sor/ResultsPanel";
import { ShareWithOffice } from "@/components/site/ShareWithOffice";
import { StepWalkthrough } from "@/components/sor/StepWalkthrough";
import { TermsMatrix } from "@/components/sor/TermsMatrix";
import { TermsCards } from "@/components/sor/TermsCards";
import { QuickTermCalc } from "@/components/sor/QuickTermCalc";
import { ChildTermsPanel } from "@/components/sor/ChildTermsPanel";
import { InfoTip } from "@/components/sor/InfoTip";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ldScript, webApplicationLd } from "@/lib/seo/jsonLd";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const HOME_TITLE = "Schedule of Reductions Calculator 2026-27 | SOR Calculator";
const HOME_DESC =
  "Free calculator for the 2026-27 Direct Loan Schedule of Reductions. Enter enrollment and grade level to see reduced annual limits, with sources and steps.";
const HOME_META_DESC =
  "Free 2026-27 Schedule of Reductions (SOR) calculator for financial aid offices. Enter enrollment and grade level to get reduced Direct Loan annual limits, with the 34 CFR 685.203 source and steps.";

export const Route = createFileRoute("/")({
  component: SORCalculatorPage,
  head: () => ({
    meta: [
      { title: HOME_TITLE },
      { name: "description", content: HOME_META_DESC },
      { property: "og:title", content: HOME_TITLE },
      { property: "og:description", content: HOME_DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sor.myproduct.life/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: HOME_TITLE },
      { name: "twitter:description", content: HOME_DESC },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/" }],
    scripts: [
      ldScript(
        webApplicationLd("https://sor.myproduct.life/", HOME_DESC, [
          "Student and loan period inputs",
          "Per-term enrollment",
          "Sources and methods",
        ]),
      ),
    ],
  }),
});

const STANDARD_KEYS: TermKey[] = ["term1", "term2", "term3", "term4"];
const OPTIONAL_KEYS: { key: TermKey; toggle: keyof SORInputs }[] = [
  { key: "winter1", toggle: "includeWinter1" },
  { key: "winter2", toggle: "includeWinter2" },
  { key: "summer1", toggle: "includeSummer1" },
  { key: "summer2", toggle: "includeSummer2" },
];

type VersionEntry = { version: string; headline: string; changes: string[] };

const VERSION_HISTORY: VersionEntry[] = [
  {
    version: "v59.2",
    headline: "Choose the FAQ or Handbook method for Grad PLUS",
    changes: [
      "Graduate students with the loan limit exception get a Grad PLUS method switch: FAQ or Handbook.",
      "FAQ stays the default, so existing results don't change. Both amounts still show when they differ.",
      "The API and MCP accept the same choice as gradPlusBasis.",
    ],
  },
  {
    version: "v59.1",
    headline: "Clearer loan caps, safer review holds, and Ask SOR",
    changes: [
      "A cap on Subsidized now asks for the reason, so eligible Unsubsidized is not understated.",
      "Payments from another term hold a single-term loan for review on this page, in the API, and in the MCP tools.",
      "Added documented Parent PLUS exceptional circumstances.",
      "Traditional proration needs both school-calculated loan limits before any amount is shown.",
      "Added Ask SOR for plain-language student questions.",
    ],
  },
  {
    version: "v57",
    headline: "Single-term selection, calendar applicability, and validated history inputs",
    changes: [
      "Select a specific payment period for a one-term loan without changing the school's academic-year term count.",
      "Separate supported nonstandard terms from nonterm and review-only calendars.",
      "Require actual credits for paid terms and Parent PLUS aggregate usage when those facts change eligibility.",
      "Correct Parent PLUS aggregate-boundary handling and below-half-time annual payout diagnostics.",
    ],
  },
  {
    version: "v56",
    headline:
      "V56 online parity, applicability guard, structured explanations, and student estimate",
    changes: [
      "Corrected single-term Grad PLUS sizing so a loan-period COA gap is not halved twice.",
      "Added a traditional 685.203 proration guard so a valid undergraduate proration path suppresses a second SOR reduction.",
      "Added structured calculation stages, warnings, modeled-versus-external checks, and release metadata for online results.",
      "Added a student-facing standard Fall and Spring estimate at /student using the same tested engine.",
    ],
  },
  {
    version: "v41",
    headline: "Loan-period scope, Single-term mode, COA/OFA caps, Grad PLUS grandfathering",
    changes: [
      "Added a clear loan period scope option so schools can choose annual or multi-term treatment, or a true single-term loan calculation.",
      "Added single-term loan calculation support. When Single-term is selected, the calculator uses the single-term portion of borrower eligibility and does not apply Equal or Proportional multi-term distribution logic.",
      "Improved handling for less-than-half-time terms. LTHT terms can still count in the annual SOR calculation when appropriate, but final payout stays $0 for terms where the student is not eligible for a disbursement.",
      "Fixed one-eligible-term annual scenarios, such as 12 / 3 / 3 or 3 / 15, so the eligible term receives the correct reduced annual amount without being reduced a second time by a proportional split.",
      "Added stronger COA and other-aid limits before SOR is applied. The calculator now prevents Sub, Unsub, and Grad PLUS from exceeding remaining COA-based eligibility.",
      "Updated final Direct Loan outputs to whole dollars and clarified that displayed SOR eligibility amounts are gross loan amounts, not net of loan fees.",
      "Added Grad PLUS support for grandfathered scenarios, including COA-based Grad PLUS eligibility and SOR distribution across terms.",
      "Restored and verified summer, winter, and additional-term toggles so optional modules and extra terms activate correctly when selected.",
      "Added denominator controls for required versus optional modules, so schools can include or exclude optional summer or winter modules from the full-time academic-year denominator when appropriate.",
      "Improved paid-history handling. If a student was already paid and later enrollment changes, the calculator subtracts prior paid amounts and calculates only the remaining allowable payout.",
      "Added clearer warnings and status messages so users can see when SOR is active, when Single-term mode is active, when no payable term exists, or when the selected loan-period scope needs review.",
      "Improved usability notes and visual cues, including clearer COA guidance, a more visible Equal versus Proportional selector, and cleaner default setup values for demonstrations and client use.",
    ],
  },
];

function OverrideCapsBlock({
  inputs,
  update,
}: {
  inputs: SORInputs;
  update: (patch: Partial<SORInputs>) => void;
}) {
  const lim = lookupLimits(
    inputs.gradeLevel,
    inputs.dependency,
    qualifyingParentPlusDenial(inputs),
    inputs.loanLimitException !== false,
  );
  const drift = inputs.subStatutory !== lim.sub || inputs.unsubStatutory !== lim.unsub;
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField
          label="Sub statutory cap"
          prefix="$"
          value={inputs.subStatutory}
          onChange={(v) => update({ subStatutory: v })}
        />
        <NumberField
          label="Unsub statutory cap"
          prefix="$"
          value={inputs.unsubStatutory}
          onChange={(v) => update({ unsubStatutory: v })}
        />
      </div>
      {drift ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-[11px] text-warning-foreground">
          <span className="font-semibold uppercase tracking-wide">Override active</span>
          <span className="flex-1 min-w-[200px]">
            Manual caps differ from the {GRADE_LABELS[inputs.gradeLevel]} lookup (
            {fmtCurrency(lim.sub)} Sub / {fmtCurrency(lim.unsub)} Unsub). The Combined Limit
            Shifting Rule will use your manual values, not the statutory table.
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 rounded-md text-[11px]"
            onClick={() =>
              update({
                overrideLimits: false,
                subStatutory: lim.sub,
                unsubStatutory: lim.unsub,
              })
            }
          >
            Snap back to lookup
          </Button>
        </div>
      ) : null}
    </>
  );
}

function SORCalculatorPage() {
  const [inputs, setInputs] = React.useState<SORInputs>(() => defaultInputs());
  const [activeScenario, setActiveScenario] = React.useState<string>("");
  const [resultView, setResultView] = React.useState<"table" | "cards">("table");
  const [requiresSchoolCaps, setRequiresSchoolCaps] = React.useState(false);
  const calendar = calendarGate(inputs);
  const intake = React.useMemo(() => normalizeV2Input({
    ...inputs,
    ...(inputs.parentPlusExceptional ? { parentPlusEligibilityBasis: "documentedExceptionalCircumstances" } : {}),
  } as CalculateV2Input), [inputs]);
  const awardHolds = [
    ...intake.awardReviewReasons,
    ...intake.missingRequiredInputs.map(({question}) => question),
    ...(requiresSchoolCaps ? ["Enter the school-verified loan caps and Subsidized cap reason in the workbook or v2 API."] : []),
  ];
  const showAmounts = !calendar && !awardHolds.length;
  const results = React.useMemo(() => calculateSORWithChildTerms(inputs), [inputs]);

  const update = (patch: Partial<SORInputs>) => {
    setActiveScenario("");
    setInputs((p) => ({ ...p, ...patch }));
  };
  const updateTerm = (key: TermKey, patch: Partial<SORInputs["terms"][TermKey]>) => {
    setActiveScenario("");
    setInputs((p) => ({ ...p, terms: { ...p.terms, [key]: { ...p.terms[key], ...patch } } }));
  };
  const loadScenario = (s: Scenario) => {
    setRequiresSchoolCaps(false);
    const built = s.build();
    // Normalize statutory caps from the lookup table whenever the scenario
    // does NOT explicitly use overrideLimits, so a stale or omitted scenario
    // value can never desync from the grade-level lookup. The engine also
    // resolves caps internally, but this keeps the displayed Sub/Unsub
    // statutory inputs honest.
    if (!built.overrideLimits) {
      const lim = lookupLimits(
        built.gradeLevel,
        built.dependency,
        qualifyingParentPlusDenial(built),
        built.loanLimitException !== false,
      );
      built.subStatutory = lim.sub;
      built.unsubStatutory = lim.unsub;
    }
    setInputs(built);
    setActiveScenario(s.id);
  };

  // Sync standard-term count → enabled flags
  React.useEffect(() => {
    setInputs((p) => {
      const next = { ...p, terms: { ...p.terms } };
      let changed = false;
      STANDARD_KEYS.forEach((k, idx) => {
        const shouldBeOn = idx < p.numStandardTerms;
        if (next.terms[k].enabled !== shouldBeOn) {
          next.terms[k] = { ...next.terms[k], enabled: shouldBeOn };
          changed = true;
        }
      });
      return changed ? next : p;
    });
  }, [inputs.numStandardTerms]);

  React.useEffect(() => {
    setInputs((p) => {
      const next = { ...p, terms: { ...p.terms } };
      let changed = false;
      OPTIONAL_KEYS.forEach(({ key, toggle }) => {
        const want = Boolean(p[toggle]);
        if (next.terms[key].enabled !== want) {
          next.terms[key] = { ...next.terms[key], enabled: want };
          changed = true;
        }
      });
      return changed ? next : p;
    });
  }, [inputs.includeSummer1, inputs.includeSummer2, inputs.includeWinter1, inputs.includeWinter2]);

  // Auto-populate Sub/Unsub statutory caps from grade lookup unless overridden
  React.useEffect(() => {
    if (inputs.overrideLimits) return;
    const lim = lookupLimits(
      inputs.gradeLevel,
      inputs.dependency,
      qualifyingParentPlusDenial(inputs),
      inputs.loanLimitException !== false,
    );
    setInputs((p) => {
      if (p.subStatutory === lim.sub && p.unsubStatutory === lim.unsub) return p;
      return { ...p, subStatutory: lim.sub, unsubStatutory: lim.unsub };
    });
  }, [
    inputs.gradeLevel,
    inputs.dependency,
    inputs.parentPlusDenied,
    inputs.parentPlusAggregateUsed,
    inputs.awardYear,
    inputs.loanLimitException,
    inputs.overrideLimits,
  ]);

  // If the user toggles Award Year and the current Grade Level is no longer
  // valid for that AY (e.g. picked Graduate while on 2025-26), snap to the
  // first allowed code so the dropdown never shows an invalid selection.
  React.useEffect(() => {
    const ay = inputs.awardYear ?? "2026-27";
    const allowed = gradeLevelsForAwardYear(ay);
    if (!allowed.includes(inputs.gradeLevel) && allowed.length > 0) {
      setInputs((p) => ({ ...p, gradeLevel: allowed[0] }));
    }
  }, [inputs.awardYear, inputs.gradeLevel]);

  const activeTermKeys: TermKey[] = TERM_ORDER.filter((k) => {
    const stdIdx = STANDARD_KEYS.indexOf(k);
    if (stdIdx >= 0 && stdIdx < inputs.numStandardTerms) return true;
    const opt = OPTIONAL_KEYS.find((o) => o.key === k);
    if (opt && Boolean(inputs[opt.toggle])) return true;
    return false;
  });
  const reviewMessages: string[] = [];
  if (
    inputs.loanPeriodScope === "singleTerm" &&
    (!inputs.singleTermPaymentPeriod || !activeTermKeys.includes(inputs.singleTermPaymentPeriod))
  ) {
    reviewMessages.push("Select an enabled single-term payment period.");
  }
  if (
    inputs.parentPlusDenied &&
    inputs.dependency === "dependent" &&
    !isGradOrProf(inputs.gradeLevel) &&
    inputs.awardYear === "2026-27" &&
    !inputs.loanLimitException &&
    inputs.parentPlusAggregateUsed == null
  ) {
    reviewMessages.push("Enter verified Parent PLUS aggregate usage.");
  }
  if (inputs.viewMode === "disbursement") {
    for (const key of activeTermKeys) {
      const term = inputs.terms[key];
      if (
        hasHistoricalActivity(term) &&
        term.actualCredits == null
      ) {
        reviewMessages.push(`Enter actual credits for paid ${TERM_LABELS[key]}.`);
      }
    }
  }
  if (calendar) reviewMessages.push(...calendar.reviewReasons);

  const scenarioGroups = Array.from(new Set(SCENARIOS.map((s) => s.group)));
  const currentScenario = SCENARIOS.find((s) => s.id === activeScenario);
  const isDisbursementMode = inputs.viewMode === "disbursement";
  const gradLocked = isGradOrProf(inputs.gradeLevel);

  const splitPreview = splitNeed(inputs.annualNeed, inputs.subStatutory, inputs.unsubStatutory);

  return (
    <div className="min-h-screen" style={{ background: "var(--gradient-subtle)" }}>
      <a href="#results-region" className="skip-link">
        Skip to results
      </a>
      {/* Page header (site-wide nav lives in the global header above this) */}
      <header className="border-b border-border/60 bg-background/85">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h1 className="flex items-center gap-1.5 text-base font-semibold leading-tight text-foreground sm:text-lg">
                Schedule of Reductions - One Big Beautiful Bill Less Than Full-Time Reduction
                <InfoTip label="About Schedule of Reductions" size="sm">
                  The Schedule of Reductions (SOR) calculates how Direct Loan annual limits are
                  reduced for less-than-full-time enrollment under the One Big Beautiful Bill Act
                  and 34 CFR 685.203. This tool computes the SOR %, the reduced Sub / Unsub / Grad
                  PLUS annual pools, and the per-term disbursements.
                </InfoTip>
              </h1>
              <p className="text-[10px] italic text-muted-foreground/80 sm:text-[11px]">
                built by{" "}
                <a
                  href="https://www.linkedin.com/in/tirath-c-7228b814/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-credit-maroon underline-offset-2 hover:underline"
                >
                  tirath chhatriwala
                </a>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:block">
              <div className="flex items-center gap-1">
                <Select
                  value={activeScenario}
                  onValueChange={(id) => {
                    const s = SCENARIOS.find((x) => x.id === id);
                    if (s) loadScenario(s);
                  }}
                >
                  <SelectTrigger className="h-9 w-[280px] rounded-lg">
                    <FileSpreadsheet className="h-4 w-4" />
                    <SelectValue placeholder="Load a scenario…" />
                  </SelectTrigger>
                  <SelectContent>
                    {scenarioGroups.map((g) => (
                      <SelectGroup key={g}>
                        <SelectLabel>{g}</SelectLabel>
                        {SCENARIOS.filter((s) => s.group === g).map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.title}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
                <InfoTip label="About scenarios">
                  Pre-built use cases for quick reference. Selecting one overwrites all current
                  inputs.
                </InfoTip>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setInputs(defaultInputs());
                  setActiveScenario("");
                  setRequiresSchoolCaps(false);
                }}
                className="rounded-lg"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
              <InfoTip label="About reset">
                Clears all inputs back to defaults. Cannot be undone.
              </InfoTip>
            </div>
          </div>
        </div>
      </header>

      <ProductVoiceStrip />
      <StartHereStrip />

      {/* Mobile scenario picker */}
      <div className="border-b border-border/60 bg-background/70 px-4 py-3 md:hidden">
        <Select
          value={activeScenario}
          onValueChange={(id) => {
            const s = SCENARIOS.find((x) => x.id === id);
            if (s) loadScenario(s);
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-lg">
            <FileSpreadsheet className="h-4 w-4" />
            <SelectValue placeholder="Load a scenario…" />
          </SelectTrigger>
          <SelectContent>
            {scenarioGroups.map((g) => (
              <SelectGroup key={g}>
                <SelectLabel>{g}</SelectLabel>
                {SCENARIOS.filter((s) => s.group === g).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 lg:py-6">
        {currentScenario ? (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
              <BookOpen className="h-3.5 w-3.5" />
              Scenario loaded · {currentScenario.group}
            </div>
            <div className="text-sm font-semibold text-foreground">{currentScenario.title}</div>
            <p className="mt-1 text-xs text-muted-foreground">{currentScenario.summary}</p>
            {currentScenario.expected ? (
              <p className="mt-2 rounded-md bg-background/70 px-3 py-2 text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">Expected:</span>{" "}
                {currentScenario.expected}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Quick calc widget */}
        <QuickTermCalc />

        {/* Section A - compact inputs */}
        <Section
          letter="A"
          title="Student & Loan Period"
          description="Grade, dependency, and the single Annual Financial Need that drives Sub/Unsub split."
          tooltip="Inputs that determine the statutory loan ceilings and baseline Sub/Unsub split per the Combined Limit Shifting Rule (34 CFR 685.203)."
        >
          {/* Row 1 - Award Year drives which Grade Levels are valid, so it
              MUST be selected first. */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Award Year</Label>
                <InfoTip>
                  SOR is tied to the 2026-27 award year. A 2025-26 loan disbursed after 7/1/2026 is
                  NOT subject to SOR. The available Grade Levels also depend on the Award Year.
                </InfoTip>
              </div>
              <RadioGroup
                value={inputs.awardYear ?? "2026-27"}
                onValueChange={(v) => update({ awardYear: v as "2025-26" | "2026-27" })}
                className="grid grid-cols-2 gap-1.5"
              >
                {(["2025-26", "2026-27"] as const).map((y) => (
                  <Label
                    key={y}
                    htmlFor={`ay-${y}`}
                    className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 text-xs has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                  >
                    <RadioGroupItem id={`ay-${y}`} value={y} />
                    <span className="font-medium">{y}</span>
                  </Label>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Loan Period Scope</Label>
                <InfoTip>
                  Annual or multi-term uses the full academic-year SOR calculation. Single-term is
                  only for a true one-term loan period, such as spring-only, transfer,
                  grade-advancement, or separate summer-only loans.
                </InfoTip>
              </div>
              <Select
                value={inputs.loanPeriodScope ?? "annualMultiTerm"}
                onValueChange={(v) => update({ loanPeriodScope: v as LoanPeriodScope })}
              >
                <SelectTrigger className="h-9 rounded-lg border-primary/50 bg-primary/5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="annualMultiTerm">Annual / Multi-term</SelectItem>
                  <SelectItem value="singleTerm">Single-term loan period</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {inputs.loanPeriodScope === "singleTerm" ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-medium">Single-term payment period *</Label>
                  <InfoTip>
                    Select the one term covered by this loan. Keep the academic-year term count
                    above at the school's actual academic-year structure.
                  </InfoTip>
                </div>
                <Select
                  value={inputs.singleTermPaymentPeriod ?? "notSelected"}
                  onValueChange={(v) =>
                    update({
                      singleTermPaymentPeriod: v === "notSelected" ? undefined : (v as TermKey),
                    })
                  }
                >
                  <SelectTrigger className="h-9 rounded-lg border-primary/50 bg-primary/5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="notSelected">Select payment period</SelectItem>
                    {activeTermKeys.map((key) => (
                      <SelectItem key={key} value={key}>
                        {TERM_LABELS[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!inputs.singleTermPaymentPeriod ? (
                  <p className="text-xs text-warning-foreground">
                    Choose the payment period before using the result.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Loan Limit Exception</Label>
                <InfoTip>
                  Grandfathered? Switches the Sub/Unsub annual limit table between the legacy values
                  and the OBBB 2026-27 values. For 2026-27, Grad PLUS is only calculated in the
                  legacy or interim-exception lane, and aggregate or lifetime limits must still be
                  checked outside this SOR engine.
                </InfoTip>
              </div>
              <Label className="flex h-9 cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 text-xs">
                <span className="font-medium">
                  {inputs.loanLimitException
                    ? "Grandfathered (Legacy)"
                    : "Non-grandfathered (OBBB)"}
                </span>
                <Switch
                  checked={Boolean(inputs.loanLimitException)}
                  onCheckedChange={(v) => update({ loanLimitException: v })}
                />
              </Label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">
                  Dependency {gradLocked ? "· locked" : ""}
                </Label>
                <InfoTip>
                  Independent students get the additional Unsub allowance. Graduate / professional
                  are always Independent (locked).
                </InfoTip>
              </div>
              <RadioGroup
                value={gradLocked ? "independent" : inputs.dependency}
                onValueChange={(v) => update({ dependency: v as Dependency })}
                className="grid grid-cols-2 gap-1.5"
              >
                {(["dependent", "independent"] as Dependency[]).map((d) => (
                  <Label
                    key={d}
                    htmlFor={`dep-${d}`}
                    className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 text-xs has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 ${
                      gradLocked && d === "dependent" ? "pointer-events-none opacity-40" : ""
                    }`}
                  >
                    <RadioGroupItem id={`dep-${d}`} value={d} disabled={gradLocked} />
                    <span className="font-medium capitalize">{d}</span>
                  </Label>
                ))}
              </RadioGroup>
            </div>

            <NumberField
              label="AY Full-Time Credits"
              value={inputs.ayFtCredits}
              step={0.5}
              onChange={(v) => update({ ayFtCredits: v })}
              hint="SOR % denominator"
              tooltip="The denominator for the SOR % (Σ AY enrolled credits ÷ AY full-time credits). Example: 24 FT credits per year for a typical undergrad SAY."
            />
          </div>

          {/* Row 2 - Grade Level (filtered by Award Year) + Need + COA inputs */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Grade Level</Label>
                <InfoTip>
                  Student Level Code (SLC). Determines the statutory Sub/Unsub annual maximums per
                  34 CFR 685.203. Available Grade Levels depend on the selected Award Year - confirm
                  with current ED guidance before production use.
                </InfoTip>
              </div>
              <Select
                value={inputs.gradeLevel}
                onValueChange={(v) => update({ gradeLevel: v as GradeLevel })}
              >
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {gradeGroupsForAwardYear(inputs.awardYear ?? "2026-27").map((g) => (
                    <SelectGroup key={g.label}>
                      <SelectLabel>{g.label}</SelectLabel>
                      {g.codes.map((c) => (
                        <SelectItem key={c} value={c}>
                          {GRADE_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <NumberField
              label="Annual Financial Need"
              prefix="$"
              value={inputs.annualNeed}
              onChange={(v) => update({ annualNeed: v })}
              hint={!showAmounts ? undefined : `Sub baseline ${fmtCurrency(results.subBaseline)} · Unsub baseline ${fmtCurrency(results.unsubBaseline)}`}
              tooltip="Cost of Attendance minus EFC/SAI minus other aid. Drives the Sub baseline. Unsub is NOT need-based - it is calculated from the Combined Limit Shifting Rule."
            />

            <NumberField
              label="Cost of Attendance"
              prefix="$"
              value={inputs.coa ?? 0}
              onChange={(v) => update({ coa: v })}
              tooltip="Total COA for the academic year. This is a hard cap for Sub, Unsub, and Grad PLUS before SOR. If COA is 0, Direct Loan eligibility calculates as 0."
            />
            <NumberField
              label="Other Non-PLUS Aid"
              prefix="$"
              value={inputs.otherAid ?? 0}
              onChange={(v) => update({ otherAid: v })}
              tooltip="Pell, grants, scholarships, outside loans. Excludes Sub/Unsub/PLUS by definition."
            />
            <NumberField
              label="Requested Grad PLUS"
              prefix="$"
              value={inputs.requestedGradPlus ?? 0}
              onChange={(v) => update({ requestedGradPlus: v })}
              hint={
                !showAmounts ? undefined : gradLocked
                  ? `Initial Max DLGP: ${fmtCurrency(results.initialGradPlus)}`
                  : "Grad/Professional only"
              }
              tooltip="Student-requested Grad PLUS amount. This public engine only calculates Grad PLUS for graduate/professional borrowers in the legacy or interim-exception lane and does not determine NSLDS aggregate or lifetime remaining eligibility."
            />
          </div>

          {gradLocked && inputs.loanLimitException && inputs.awardYear !== "2025-26" ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-1.5">
                <Label id="grad-plus-method" className="text-xs font-medium">
                  Grad PLUS method
                </Label>
                <InfoTip label="About the Grad PLUS method">
                  ED has published two methods for a reduced Grad PLUS loan. The July 2026 FAQ
                  (questions 19 and 20) subtracts the reduced Unsubsidized amount. The FSA Handbook
                  (Vol. 8, Ch. 4) subtracts the Unsubsidized amount before the reduction. Your
                  school decides which one to follow.
                </InfoTip>
              </div>
              <RadioGroup
                aria-labelledby="grad-plus-method"
                value={inputs.gradPlusBasis ?? "faq"}
                onValueChange={(v) => update({ gradPlusBasis: v as SORInputs["gradPlusBasis"] })}
                className="flex gap-4"
              >
                {([["faq", "FAQ"], ["handbook", "Handbook"]] as const).map(([value, label]) => (
                  <Label
                    key={value}
                    htmlFor={`gp-basis-${value}`}
                    className="flex cursor-pointer items-center gap-2 text-sm font-normal"
                  >
                    <RadioGroupItem id={`gp-basis-${value}`} value={value} />
                    {label}
                  </Label>
                ))}
              </RadioGroup>
            </div>
          ) : null}

          {showAmounts && !results.sorApplicable ? (
            <div className="mt-2 rounded-lg border border-muted bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground">SOR not applicable</span> for award
              year {results.awardYear} - pre-OBBB rules in effect, no enrollment-based reduction
              applied.
            </div>
          ) : null}

          <div className="mt-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-[11px] text-primary">
            Final SOR eligibility amounts are gross Direct Loan amounts. They are not net of loan
            fees.
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Standard terms</Label>
                <InfoTip>
                  Number of standard terms in the academic year (Fall, Spring, optionally Summer).
                </InfoTip>
              </div>
              <RadioGroup
                value={String(inputs.numStandardTerms)}
                onValueChange={(v) => update({ numStandardTerms: Number(v) as 1 | 2 | 3 | 4 })}
                className="grid grid-cols-4 gap-1.5"
              >
                {[1, 2, 3, 4].map((n) => (
                  <Label
                    key={n}
                    htmlFor={`nst-${n}`}
                    className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                  >
                    <RadioGroupItem id={`nst-${n}`} value={String(n)} />
                    <span className="font-medium">{n}</span>
                  </Label>
                ))}
              </RadioGroup>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Calendar</Label>
                <InfoTip>
                  Select the actual program calendar. Substantially equal nonstandard terms need at
                  least nine weeks for this SOR lane. Nonterm and clock-hour programs do not use
                  this SOR calculation. Unresolved or subscription calendars require review.
                </InfoTip>
              </div>
              <Select
                value={
                  inputs.calType <= 2
                    ? inputs.calType === 1
                      ? "standardTermSay"
                      : "standardTermBbay"
                    : (inputs.calendarCategory ?? "nonstandardNeedsReview")
                }
                onValueChange={(v) =>
                  update({
                    ayType: v === "nonstandardNonSE9W" ? "BBAY3" : inputs.ayType === "BBAY3" ? "SAY" : inputs.ayType,
                    calendarCategory: (v.startsWith("standardTerm")
                      ? "standardTerm"
                      : v) as SORInputs["calendarCategory"],
                    calType: (v === "standardTermSay"
                      ? 1
                      : v === "standardTermBbay"
                        ? 2
                        : v.startsWith("nonstandard")
                          ? 3
                          : 4) as CalType,
                  })
                }
              >
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standardTermSay">Standard term, SAY</SelectItem>
                  <SelectItem value="standardTermBbay">Standard term, BBAY</SelectItem>
                  <SelectItem value="nonstandardEqualNineWeeks">
                    Nonstandard term, equal and at least nine weeks
                  </SelectItem>
                  <SelectItem value="nonstandardNonSE9W">Nonstandard, not substantially equal or under nine weeks (BBAY 3)</SelectItem>
                  <SelectItem value="nonstandardNeedsReview">
                    Other nonstandard term, review required
                  </SelectItem>
                  <SelectItem value="nontermCreditHour">Nonterm credit-hour</SelectItem>
                  <SelectItem value="clockHour">Clock-hour</SelectItem>
                  <SelectItem value="subscription">Subscription, review required</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">Program Level</Label>
                <InfoTip>
                  Undergraduate vs. Graduate. Drives the grade-code lookup and aggregate caps.
                </InfoTip>
              </div>
              <Select
                value={inputs.programLevel}
                onValueChange={(v) => update({ programLevel: v as SORInputs["programLevel"] })}
              >
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="undergraduate">Undergraduate</SelectItem>
                  <SelectItem value="graduate">Graduate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs font-medium">AY Type</Label>
                <InfoTip>
                  SAY = Scheduled Academic Year (fixed calendar). BBAY = Borrower-Based Academic
                  Year (floats with enrollment).
                </InfoTip>
              </div>
              <Select
                value={inputs.ayType}
                onValueChange={(v) => update({ ayType: v as SORInputs["ayType"] })}
              >
                <SelectTrigger className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SAY">SAY</SelectItem>
                  <SelectItem value="BBAY1">BBAY1</SelectItem>
                  <SelectItem value="BBAY2">BBAY2</SelectItem>
                  <SelectItem value="BBAY3">BBAY3</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Optional terms + flags row */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {[
              { k: "includeWinter1" as const, label: "Winter 1" },
              { k: "includeWinter2" as const, label: "Winter 2" },
              { k: "includeSummer1" as const, label: "Summer 1" },
              { k: "includeSummer2" as const, label: "Summer 2" },
            ].map(({ k, label }) => (
              <Label
                key={k}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs"
              >
                <Switch
                  checked={Boolean(inputs[k])}
                  onCheckedChange={(v) => update({ [k]: v } as Partial<SORInputs>)}
                />
                <span className="font-medium">{label}</span>
              </Label>
            ))}
            <Label
              className={`flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs ${
                gradLocked || inputs.dependency !== "dependent" ? "opacity-40" : ""
              }`}
            >
              <Switch
                checked={inputs.parentPlusDenied}
                disabled={gradLocked || inputs.dependency !== "dependent"}
                onCheckedChange={(v) => update({ parentPlusDenied: v, parentPlusExceptional: false })}
              />
              <span className="font-medium">Parent PLUS denied</span>
              <InfoTip>
                Triggers the additional Unsub allowance for dependent undergraduates whose parent
                was denied a PLUS loan.
              </InfoTip>
            </Label>
            <Label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs">
              <Switch
                checked={Boolean(inputs.parentPlusExceptional)}
                disabled={gradLocked || inputs.dependency !== "dependent"}
                onCheckedChange={(v) => update({ parentPlusExceptional: v, parentPlusDenied: false })}
              />
              <span>Documented Parent PLUS exceptional circumstances</span>
            </Label>
            {(inputs.parentPlusDenied || inputs.parentPlusExceptional) &&
            inputs.dependency === "dependent" &&
            !gradLocked &&
            inputs.awardYear !== "2025-26" &&
            !inputs.loanLimitException ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-medium">
                    Parent PLUS aggregate already used *
                  </Label>
                  <InfoTip>
                    Enter the amount already borrowed against the parent's $65,000 aggregate limit.
                    Additional dependent Unsub eligibility is unavailable once that limit is
                    reached.
                  </InfoTip>
                </div>
                <CompactNumNullable
                  value={inputs.parentPlusAggregateUsed ?? null}
                  onChange={(v) => update({ parentPlusAggregateUsed: v })}
                  wide
                  pendingHint="Enter the parent's aggregate usage before using the result"
                />
              </div>
            ) : null}
            <Label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs">
              <Switch
                checked={inputs.overrideLimits}
                onCheckedChange={(v) => update({ overrideLimits: v })}
              />
              <span className="font-medium">Override statutory limits</span>
              <InfoTip>
                Manually enter Sub/Unsub maximums instead of using the grade-level lookup. Use only
                for edge cases.
              </InfoTip>
            </Label>
          </div>

          {inputs.overrideLimits ? (
            <OverrideCapsBlock inputs={inputs} update={update} />
          ) : !showAmounts ? null : (
            <div className="mt-3 border-t border-border/60 pt-3">
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-foreground">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Computed baselines:
                </span>
                <span className="font-semibold tabular-nums">
                  Sub baseline {fmtCurrency(results.subBaseline)}
                </span>
                <span className="text-muted-foreground">·</span>
                <span className="font-semibold tabular-nums">
                  Unsub baseline {fmtCurrency(results.unsubBaseline)}
                </span>
                <span className="text-muted-foreground/70">
                  · from {fmtCurrency(results.effectiveSubStatutory)} Sub +{" "}
                  {fmtCurrency(results.effectiveUnsubStatutory)} Unsub ={" "}
                  {fmtCurrency(results.effectiveCombinedLimit)} combined limit
                </span>
                {results.additionalUnsubBase > 0 ? (
                  <span className="font-semibold text-accent-foreground">
                    · + {fmtCurrency(results.additionalUnsubBase)} additional Unsub
                  </span>
                ) : null}
                <InfoTip>
                  Step 1 of the SOR engine. Sub baseline = MIN(Sub stat cap, Annual Need). Unsub
                  baseline = (Sub stat cap + Unsub stat cap) − Sub baseline, capped by Unsub stat
                  cap (Combined Limit Shifting Rule).
                </InfoTip>
              </p>
            </div>
          )}
        </Section>

        {/* Section B - per-term inline grid */}
        <Section
          letter="B"
          title="Per-term Enrollment"
          description={
            isDisbursementMode
              ? "Disbursement view: tick Disbursed when funds release; enter Actual credits at that point."
              : "Half-time cliff = FT ÷ 2. Below half-time → ineligible (no disbursement)."
          }
          tooltip="Per-term FT thresholds, enrollment, paid amounts, refunds, and COA caps. Each row drives the per-term calculation in the Results matrix below."
        >
          {activeTermKeys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No terms enabled yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-[11px]">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-2 py-2 font-medium">Term</th>
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        FT
                        <InfoTip>
                          Full-time credit threshold for THIS term. Half-time = FT ÷ 2.
                        </InfoTip>
                      </span>
                    </th>
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        {isDisbursementMode ? "Planned" : "Enrolled"}
                        <InfoTip>
                          Plan view: what you expect the student to take. Disbursement view: planned
                          credits at original disbursement.
                        </InfoTip>
                      </span>
                    </th>
                    {isDisbursementMode ? (
                      <>
                        <th className="px-2 py-2 font-medium">
                          <span className="inline-flex items-center gap-1">
                            Disbursed?
                            <InfoTip>
                              Mark when funds have actually released. Disbursed terms are anchored -
                              the engine cannot retroactively change them.
                            </InfoTip>
                          </span>
                        </th>
                        <th className="px-2 py-2 font-medium">
                          <span className="inline-flex items-center gap-1">
                            Actual
                            <InfoTip>
                              Credits the student is actually enrolled in at the disbursement point
                              in time.
                            </InfoTip>
                          </span>
                        </th>
                      </>
                    ) : null}
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        Paid Sub
                        <InfoTip>
                          Sub amount already disbursed. Locks ONLY the Sub bucket for this term.
                          Leave blank if you have not entered Sub yet - blank is not the same as $0.
                          Enter 0 explicitly to anchor at zero.
                        </InfoTip>
                      </span>
                    </th>
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        Paid Unsub
                        <InfoTip>
                          Unsub amount already disbursed. Locks ONLY the Unsub bucket for this term.
                          Sub and Unsub are anchored independently - entering one does not zero the
                          other.
                        </InfoTip>
                      </span>
                    </th>
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        Refund S/U
                        <InfoTip>
                          Subsidized / Unsubsidized refunded back. Reduces the locked Net amount for
                          this term.
                        </InfoTip>
                      </span>
                    </th>
                    <th className="px-2 py-2 font-medium">
                      <span className="inline-flex items-center gap-1">
                        COA cap S/U
                        <InfoTip>
                          Per-term Cost of Attendance cap (Sub / Unsub). Final values are clamped to
                          this.
                        </InfoTip>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {activeTermKeys.map((key) => {
                    const t = inputs.terms[key];
                    return (
                      <tr
                        key={key}
                        className="border-b border-border/40 align-middle even:bg-muted/30"
                      >
                        <td className="px-2 py-1.5 font-semibold text-foreground">
                          {TERM_LABELS[key]}
                          <div className="text-[9px] font-normal text-muted-foreground">
                            ½ @ {(t.ftCredits / 2).toFixed(1)}
                          </div>
                        </td>
                        <td className="px-2 py-1.5">
                          <CompactNum
                            value={t.ftCredits}
                            step={0.5}
                            onChange={(v) => updateTerm(key, { ftCredits: v })}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <CompactNum
                            value={t.enrolledCredits}
                            step={0.5}
                            onChange={(v) => updateTerm(key, { enrolledCredits: v })}
                          />
                        </td>
                        {isDisbursementMode ? (
                          <>
                            <td className="px-2 py-1.5">
                              <Checkbox
                                checked={t.disbursed}
                                onCheckedChange={(v) => updateTerm(key, { disbursed: Boolean(v) })}
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <CompactNumNullable
                                value={t.actualCredits}
                                onChange={(v) => updateTerm(key, { actualCredits: v })}
                                pendingHint="Enter actual credits after the prior disbursement; blank credits need review"
                              />
                            </td>
                          </>
                        ) : null}
                        <td className="px-2 py-1.5">
                          <CompactNumNullable
                            value={t.paidSub}
                            onChange={(v) => updateTerm(key, { paidSub: v })}
                            wide
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <CompactNumNullable
                            value={t.paidUnsub}
                            onChange={(v) => updateTerm(key, { paidUnsub: v })}
                            wide
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <div className="flex gap-1">
                            <CompactNumNullable
                              value={t.refundSub}
                              onChange={(v) => updateTerm(key, { refundSub: v })}
                            />
                            <CompactNumNullable
                              value={t.refundUnsub}
                              onChange={(v) => updateTerm(key, { refundUnsub: v })}
                            />
                          </div>
                        </td>
                        <td className="px-2 py-1.5">
                          <div className="flex gap-1">
                            <CompactNum
                              value={t.coaCapSub}
                              onChange={(v) => updateTerm(key, { coaCapSub: v })}
                              wide
                            />
                            <CompactNum
                              value={t.coaCapUnsub}
                              onChange={(v) => updateTerm(key, { coaCapUnsub: v })}
                              wide
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {isDisbursementMode && activeTermKeys.length > 0 ? (
            <p className="mt-2 rounded-md border border-border/40 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground">Tip:</span> Sub and Unsub are anchored{" "}
              <em>independently</em>. Entering Paid Sub does not zero Paid Unsub - leave a field
              blank until you have committed that loan type. Type{" "}
              <code className="rounded bg-background px-1">0</code> explicitly only if you intend to
              anchor the bucket at $0.
            </p>
          ) : null}

          {/* Distribution + view-mode toggles */}
          <div className="mt-4 border-t border-border/60 pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Calculation rules
              <InfoTip>
                How the engine slices the annual pool, applies enrollment intensity, and honors
                disbursement history.
              </InfoTip>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="View"
                value={inputs.viewMode}
                options={[
                  { v: "plan", label: "Plan" },
                  { v: "disbursement", label: "Disbursement" },
                ]}
                onChange={(v) => update({ viewMode: v as ViewMode })}
                tip="Plan = forward-looking projection. Disbursement = honors history; locks paid terms and redistributes the remaining annual pool to future eligible terms."
              />
              <Segmented
                label="Distribution"
                value={inputs.distributionModel}
                options={[
                  { v: "equal", label: "Equal" },
                  { v: "proportional", label: "Proportional" },
                ]}
                onChange={(v) => update({ distributionModel: v as DistributionModel })}
                tip="Equal = annual pool ÷ remaining eligible terms. Proportional = weighted by each term's enrolled credits. Equal is the regulatory default."
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/40 pt-3">
              <span className="mr-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Advanced rules
              </span>
              <Label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border/60 bg-muted/30 px-2.5 text-[11px]">
                <Switch
                  checked={inputs.applySubUnsubShift}
                  onCheckedChange={(v) => update({ applySubUnsubShift: v })}
                />
                <span>Sub→Unsub shift</span>
                <InfoTip>
                  When the student's Sub need drops below the calculated Sub amount, shift the
                  unused Sub allowance into Unsub (up to the Combined Limit). Off = excess Sub is
                  forfeited.
                </InfoTip>
              </Label>
              <Label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border/60 bg-muted/30 px-2.5 text-[11px]">
                <Switch
                  checked={Boolean(inputs.traditionalProrationApplies)}
                  onCheckedChange={(v) => update({ traditionalProrationApplies: v })}
                />
                <span>Traditional proration</span>
                <InfoTip>
                  Use only when required undergraduate proration under 685.203 applies. This
                  suppresses a second SOR reduction so the two reduction methods do not stack.
                </InfoTip>
              </Label>
              <Label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border/60 bg-muted/30 px-2.5 text-[11px]">
                <Switch checked={requiresSchoolCaps} onCheckedChange={setRequiresSchoolCaps} />
                <span>School eligibility caps apply</span>
              </Label>
            </div>
          </div>
        </Section>

        {calendar ? <section id="results-region" role="status">{calendar.reviewReasons[0]}</section>
          : awardHolds.length ? <section id="results-region" role="status">
            <p>Review required. No award or payout amounts are shown.</p>
            <ul>{awardHolds.map((reason) => <li key={reason}>{reason}</li>)}</ul>
            <p>Use the SOR workbook to document the school-verified inputs.</p>
          </section> : <>
        <ChildTermsPanel
          inputs={inputs}
          results={results}
          activeTermKeys={activeTermKeys}
          onChange={(childTerms) => update({ childTerms })}
        />

        {intake.externalChecks.length > 0 && <ul role="status">
          {intake.externalChecks.map((check) => <li key={check}>{check}</li>)}
        </ul>}

        {results.gradPlusBasisConflict && <p role="status">
          ED sources conflict.{" "}
          {[results.gradPlusBasisConflict.primary, results.gradPlusBasisConflict.alternate].map((e, i) => (
            <React.Fragment key={e.basis}>
              {e.basis === "FAQ 19-20" ? "FAQ" : "Handbook"} annual estimate: {fmtCurrency(e.amount)}
              {i === 0 ? " (in use); " : ". "}
            </React.Fragment>
          ))}
          Confirm the basis with the school before awarding.
        </p>}

        {/* Results layout - Matrix or Cards + sticky summary */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            <div className="flex justify-end">
              <ShareWithOffice />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold text-foreground">Results</h2>
                <InfoTip>
                  Table = compact view of every calculation step, term by term. Cards = per-term
                  card layout, easier on narrow viewports.
                </InfoTip>
              </div>
              <div className="inline-flex rounded-lg border border-border bg-background p-1 text-xs">
                <button
                  onClick={() => setResultView("table")}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                    resultView === "table"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <TableIcon className="h-3.5 w-3.5" /> Table
                </button>
                <button
                  onClick={() => setResultView("cards")}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                    resultView === "cards"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Cards
                </button>
              </div>
            </div>

            {resultView === "table" ? (
              <TermsMatrix results={results} scenario={currentScenario} />
            ) : (
              <TermsCards results={results} />
            )}

            <StepWalkthrough inputs={inputs} results={results} />
          </div>

          <aside className="xl:sticky xl:top-[88px] xl:self-start">
            <ResultsPanel
              results={results}
              inputs={inputs}
              reviewMessages={reviewMessages}
              scenarioTitle={currentScenario?.title}
              scenarioId={currentScenario?.id}
            />
          </aside>
        </div>
        </> }

        <section
          aria-labelledby="version-history-heading"
          className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="version-history-heading" className="text-sm font-semibold text-foreground">
              Version history
            </h2>
            <span className="rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              Changelog
            </span>
          </div>
          <div className="space-y-3">
            {VERSION_HISTORY.map((entry, idx) => (
              <details
                key={entry.version}
                className="group rounded-xl border border-border bg-background/60 p-4 open:bg-background"
              >
                <summary className="flex cursor-pointer items-start justify-between gap-3 list-none [&::-webkit-details-marker]:hidden">
                  <div className="flex items-baseline gap-2">
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                      {entry.version}
                    </span>
                    <span className="text-sm font-medium text-foreground">{entry.headline}</span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-muted-foreground group-open:hidden">
                    Show
                  </span>
                  <span className="mt-0.5 hidden text-[11px] text-muted-foreground group-open:inline">
                    Hide
                  </span>
                </summary>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  {entry.changes.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="guides-and-updates-heading"
          className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]"
        >
          <h2 id="guides-and-updates-heading" className="text-sm font-semibold text-foreground">
            Guides and updates
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li>
              <Link to="/changes" className="text-primary underline-offset-2 hover:underline">
                What changed: rules and calculator updates
              </Link>
            </li>
            <li>
              <Link to="/guides/fsa-conference-december-2026" className="text-primary underline-offset-2 hover:underline">
                What ED clarified at the December 2026 FSA conference
              </Link>
            </li>
            <li>
              <Link to="/updates" className="text-primary underline-offset-2 hover:underline">
                Aid Rule Watch: federal student aid updates
              </Link>
            </li>
            <li>
              <Link to="/methodology" className="text-primary underline-offset-2 hover:underline">
                Methodology and sources for the SOR engine
              </Link>
            </li>
          </ul>
        </section>

        <footer className="border-t border-border/60 pt-5 text-center text-[11px] text-muted-foreground">
          Modeling tool only · Verify against the FSA Handbook & 34 CFR 685.203 before disbursement.
          R2T4 (Scenarios 6 & 7) are out of scope.
        </footer>
      </main>
    </div>
  );
}

function CompactNum({
  value,
  onChange,
  step,
  wide,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  wide?: boolean;
}) {
  return (
    <input
      type="number"
      value={Number.isFinite(value) ? value : 0}
      step={step}
      min={0}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const v = e.target.value === "" ? 0 : Number(e.target.value);
        onChange(Number.isFinite(v) ? v : 0);
      }}
      className={`h-8 rounded-md border border-border bg-background px-1.5 text-right text-[11px] tabular-nums focus:outline-none focus:ring-2 focus:ring-ring ${
        wide ? "w-20" : "w-14"
      }`}
    />
  );
}

/**
 * Nullable variant for paid/refund inputs.
 *
 * - Empty string → `null` (NOT $0). The engine treats null as "not entered yet"
 *   so it will not anchor the bucket. This is what lets the user type Paid Sub
 *   first without immediately zero-anchoring Paid Unsub.
 * - "0" → `0`. Explicit zero anchor.
 * - Otherwise → the parsed number.
 */
function CompactNumNullable({
  value,
  onChange,
  wide,
  pendingHint,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  wide?: boolean;
  pendingHint?: string;
}) {
  const display = value === null ? "" : String(value);
  const isPending = value === null;
  return (
    <input
      type="number"
      value={display}
      min={0}
      placeholder="-"
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") {
          onChange(null);
          return;
        }
        const n = Number(raw);
        onChange(Number.isFinite(n) ? n : null);
      }}
      className={`h-8 rounded-md border bg-background px-1.5 text-right text-[11px] tabular-nums focus:outline-none focus:ring-2 focus:ring-ring ${
        isPending ? "border-dashed border-border/60 text-muted-foreground/70" : "border-border"
      } ${wide ? "w-20" : "w-14"}`}
      title={isPending ? (pendingHint ?? "Not entered - bucket is not anchored") : undefined}
    />
  );
}

/**
 * Accessible segmented control: ARIA radiogroup with arrow-key navigation.
 */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  tip,
}: {
  label: string;
  value: T;
  options: { v: T; label: string }[];
  onChange: (v: T) => void;
  tip?: string;
}) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = (idx + dir + options.length) % options.length;
    onChange(options[next].v);
    refs.current[next]?.focus();
  };
  return (
    <div className="flex items-center gap-2">
      <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
        {label}
        {tip ? <InfoTip>{tip}</InfoTip> : null}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex h-9 items-center rounded-lg border border-border bg-background p-0.5 text-xs shadow-sm"
      >
        {options.map((o, i) => {
          const checked = value === o.v;
          return (
            <button
              key={o.v}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(o.v)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`rounded-md px-3 py-1 font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                checked
                  ? "bg-primary text-primary-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]"
                  : "text-foreground/70 hover:bg-muted"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Orientation strip for the staff calculator. New visitors get one line of
 * context plus the three jumps they actually need; daily users dismiss it and
 * the choice is remembered locally.
 */
function StartHereStrip() {
  return <StartHereStripInner />;
}

/**
 * Product voice: who builds this and how. Kept to one slim row so the working
 * calculator stays the first thing staff see.
 */
function ProductVoiceStrip() {
  const proof = [
    { label: "Built in public", to: "/work" as const },
    { label: "Sources & methods", to: "/methodology" as const },
    { label: "Releases", to: "/releases" as const },
    { label: "Open API & MCP", to: "/api-docs" as const },
    { label: "Use in ChatGPT", to: "/mcp-guide" as const },
  ];

  return (
    <section aria-label="About this product" className="border-b border-border/60 bg-muted/30">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm leading-6 text-muted-foreground">
          <span className="font-semibold text-foreground">myproduct.life</span> - product management
          in higher-education technology: shipping federal student aid tooling from policy text to
          tested engine.{" "}
          <Link to="/about" className="font-medium text-primary underline-offset-2 hover:underline">
            About Tirath
          </Link>
        </p>
        <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium">
          {proof.map((item) => (
            <li key={item.label}>
              <Link
                to={item.to}
                className="inline-flex h-7 items-center rounded-full border border-border bg-background px-2.5 text-muted-foreground transition hover:text-foreground"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StartHereStripInner() {
  const [open, setOpen] = React.useState(true);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    setOpen(window.localStorage.getItem("sor-start-here-dismissed") !== "1");
  }, []);

  function dismiss() {
    setOpen(false);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("sor-start-here-dismissed", "1");
    }
  }

  if (!open) return null;

  return (
    <section aria-label="Start here" className="border-b border-border/60 bg-primary/5">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Start here - financial aid staff
          </p>
          <p className="mt-1.5 text-sm leading-6 text-foreground/80">
            Compute the OBBBA less-than-full-time Schedule of Reductions: the SOR percentage,
            reduced Sub / Unsub / Grad PLUS annual pools, and per-term disbursements. Engine v
            {ENGINE_VERSION}, policy year {POLICY_YEAR}, sources reviewed {POLICY_SNAPSHOT_DATE}.
            Estimates only - never an award.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <a
            href="#results-region"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 transition hover:bg-accent/10"
          >
            <Calculator className="h-4 w-4 text-primary" />
            Jump to results
          </a>
          <Link
            to="/methodology"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 transition hover:bg-accent/10"
          >
            <BookOpen className="h-4 w-4 text-primary" />
            Methodology &amp; sources
          </Link>
          <Link
            to="/student"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 transition hover:bg-accent/10"
          >
            <GraduationCap className="h-4 w-4 text-primary" />
            Student SOR estimate
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-9 items-center rounded-lg px-3 text-muted-foreground transition hover:bg-background"
          >
            Hide
          </button>
        </div>
      </div>
    </section>
  );
}
