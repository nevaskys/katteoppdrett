export interface WeightSettings {
  normalPercent: number; followPercent: number; normalGrams: number; followGrams: number;
  criticalLossPercent: number; siblingLowerPercent: number; reminderHours: number; reminders: boolean;
  gainRules?: AgeGainRules;
}
export interface GainRule { grams: number; percent: number; useGrams: boolean; usePercent: boolean; operator: 'and' | 'or' }
export interface AgeGainRules { newborn: GainRule; young: GainRule; older: GainRule }
export const DEFAULT_GAIN_RULES: AgeGainRules = {
  newborn: { grams:8, percent:5, useGrams:false, usePercent:true, operator:'or' },
  young: { grams:8, percent:5, useGrams:true, usePercent:false, operator:'or' },
  older: { grams:0, percent:0, useGrams:false, usePercent:false, operator:'or' },
};
export const DEFAULT_WEIGHT_SETTINGS: WeightSettings = {normalPercent:5,followPercent:3,normalGrams:8,followGrams:5,criticalLossPercent:10,siblingLowerPercent:25,reminderHours:24,reminders:false};
export function normalizeGainRules(raw: unknown): AgeGainRules | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const result = {} as AgeGainRules;
  for (const band of ['newborn','young','older'] as const) {
    const r = (raw as Record<string, GainRule>)[band];
    if (!r || typeof r.useGrams !== 'boolean' || typeof r.usePercent !== 'boolean' || !['and','or'].includes(r.operator) ||
      !Number.isFinite(r.grams) || r.grams < 0 || r.grams > 2000 || !Number.isFinite(r.percent) || r.percent < 0 || r.percent > 100 ||
      (r.useGrams && r.grams <= 0) || (r.usePercent && r.percent <= 0)) return null;
    result[band] = {grams:r.grams,percent:r.percent,useGrams:r.useGrams,usePercent:r.usePercent,operator:r.operator};
  }
  return result;
}
export function gainBelowRule(grams: number, percent: number, rule: GainRule): boolean {
  const failures = [...(rule.useGrams ? [grams < rule.grams] : []), ...(rule.usePercent ? [percent < rule.percent] : [])];
  return failures.length > 0 && (rule.operator === 'and' ? failures.every(Boolean) : failures.some(Boolean));
}
export function gainRuleForAge(age: number, rules: AgeGainRules): GainRule {
  return age < 7 ? rules.newborn : age < 28 ? rules.young : rules.older;
}
export function normalizeWeightSettings(raw: unknown): WeightSettings {
  const s={...DEFAULT_WEIGHT_SETTINGS};
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) return s;
  for (const key of ['normalPercent','followPercent','normalGrams','followGrams','criticalLossPercent','siblingLowerPercent','reminderHours','reminders'] as const) {
    const value=(raw as Record<string,unknown>)[key];
    if (key==='reminders') {if (typeof value==='boolean') s.reminders=value;}
    else if (typeof value==='number' && Number.isFinite(value) && value>0 && value<= (key==='reminderHours'?168:100)) s[key]=value;
  }
  if (s.followPercent>=s.normalPercent) s.followPercent=DEFAULT_WEIGHT_SETTINGS.followPercent < s.normalPercent ? DEFAULT_WEIGHT_SETTINGS.followPercent : s.normalPercent/2;
  if (s.followGrams>=s.normalGrams) s.followGrams=DEFAULT_WEIGHT_SETTINGS.followGrams < s.normalGrams ? DEFAULT_WEIGHT_SETTINGS.followGrams : s.normalGrams/2;
  return s;
}
export type WeightStatus='green'|'yellow'|'orange'|'red'|'critical';
export const WEIGHT_STATUS_LABEL: Record<WeightStatus,string>={green:'🟢 Normal',yellow:'🟡 Følg med',orange:'🟠 Krever oppfølging',red:'🔴 Vektvarsel',critical:'🚨 Kritisk varsel'};
export function classifyDailyWeight(grams:number,percent:number,ageDays:number|null,settings=DEFAULT_WEIGHT_SETTINGS):WeightStatus|null {
  if (percent<=-settings.criticalLossPercent) return 'critical';
  if (grams<=0) return 'red';
  if (ageDays===null || ageDays<0 || ageDays>=28) return null;
  if (settings.gainRules) return gainBelowRule(grams,percent,gainRuleForAge(ageDays,settings.gainRules)) ? 'yellow' : 'green';
  const value=ageDays<7?percent:grams;
  const normal=ageDays<7?settings.normalPercent:settings.normalGrams;
  const follow=ageDays<7?settings.followPercent:settings.followGrams;
  return value>=normal?'green':ageDays>=7?'yellow':value>=follow?'yellow':'orange';
}

export interface WeightContext { settings: WeightSettings; birthTimes: Record<string,string>; litterRules?: AgeGainRules | null; kittenRules?: Record<string, AgeGainRules | null> }
export function resolvedWeightSettings(context?: WeightContext, kittenId?: string) {
  const individual = kittenId ? context?.kittenRules?.[kittenId] : null;
  const rules = individual ?? context?.litterRules;
  return { settings: { ...(context?.settings ?? DEFAULT_WEIGHT_SETTINGS), ...(rules ? {gainRules:rules} : {}) },
    source: individual ? 'kattungen' : context?.litterRules ? 'kullet' : 'aldersstandard' } as const;
}
