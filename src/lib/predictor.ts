import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FIXTURE_SELECT, type FixtureWithTeams } from "@/lib/data";

/** The competitions in the weekly Predictor, most-watched in the UAE first. */
export const PREDICTOR_COMPS = ["PL", "CL", "PD", "UPL", "SPL", "SA", "ACL", "BL1", "FL1", "EGY", "TSL", "LPL", "UNL", "AGC"];
const RANK = new Map(PREDICTOR_COMPS.map((c, i) => [c, i]));

/** Clubs UAE fans turn up for. A game's weight is how many of them are playing, so Liverpool v Man City beats Ipswich v Fulham. */
const BIG_CLUBS = new Set([
  "LIV", "MCI", "MUN", "ARS", "CHE", "TOT", "NEW", // Premier League
  "RMA", "BAR", "ATM", // LaLiga
  "INT", "MIL", "JUV", "NAP", "ROM", // Serie A
  "BAY", "FCB", "BVB", "PSG", // Germany, France
  "HIL", "NAS", "ITT", "AHL", // Saudi
  "AIN", "SAH", "WAS", "JAZ", "SHA", "WAH", "NSR", // UAE
  "GS", "FB", "BJK", "TS", // Turkey
  "AHE", "NEJ", "ANS", // Lebanon
  "ZAM", "PYR", "MSR", // Egypt (Al Ahly shares AHL)
]);
/** National teams UAE fans turn up for. Only used for international competitions: codes like ESP/POR also belong to clubs. */
const BIG_NATIONS = new Set(["ESP", "ENG", "FRA", "GER", "ITA", "POR", "NED", "BEL", "CRO", "TUR"]);
const INTERNATIONAL = new Set(["UNL"]);
export const fixtureWeight = (f: FixtureWithTeams) => {
  const big = INTERNATIONAL.has(f.competition_code ?? "") ? BIG_NATIONS : BIG_CLUBS;
  return Number(big.has(f.home_team?.short_name ?? "")) + Number(big.has(f.away_team?.short_name ?? ""));
};
const byWeight = (a: FixtureWithTeams, b: FixtureWithTeams) => fixtureWeight(b) - fixtureWeight(a) || a.kickoff_at.localeCompare(b.kickoff_at);

export type BoardRow = { user_id: string; name: string; points: number; exact: number; made: number };
export type LeagueInfo = { name: string; code: string; members: number; owner_name: string | null; created_at: string; is_member: boolean; competitions: string[] | null };

/** Competitions a league can be set to, in the order shown when creating one. */
export const LEAGUE_COMPS = ["PL", "PD", "UPL", "SPL", "CL", "SA", "BL1", "FL1", "ACL", "EGY", "TSL", "LPL"];
export type MyLeague = { name: string; code: string; members: number; my_rank: number | null };

/**
 * This week's Predictor games: the next 7 days of the big competitions, at most `max` games,
 * picked so every competition gets a look-in (most-watched first, its biggest games first), then shown in kick-off order.
 */
export function usePredictorFixtures(max = 12, comps?: string[] | null) {
  return useQuery({
    queryKey: ["predictor-fixtures", max, comps?.join(",") ?? "all"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const now = Date.now();
      const { data } = await supabase.from("fixtures").select(FIXTURE_SELECT).not("status", "in", "(POSTPONED,CANCELLED)").in("competition_code", comps?.length ? comps : PREDICTOR_COMPS)
        .gt("kickoff_at", new Date(now - 150 * 60e3).toISOString()).lt("kickoff_at", new Date(now + 7 * 864e5).toISOString())
        .order("kickoff_at").limit(400);
      const all = (data ?? []) as unknown as FixtureWithTeams[];
      const byComp = new Map<string, FixtureWithTeams[]>();
      all.forEach((f) => { const c = f.competition_code ?? ""; byComp.set(c, [...(byComp.get(c) ?? []), f]); });
      byComp.forEach((l) => l.sort(byWeight)); // each competition's biggest games first
      const order = [...byComp.keys()].sort((a, b) => (RANK.get(a) ?? 99) - (RANK.get(b) ?? 99));
      const pick: FixtureWithTeams[] = [];
      // Round-robin across competitions so the Premier League leads but others still appear
      for (let round = 0; pick.length < max && round < 20; round++) {
        for (const c of order) { const f = byComp.get(c)?.[round]; if (f && pick.length < max) pick.push(f); }
      }
      return pick.sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
    },
  });
}

/** The `n` biggest open games: most big clubs first, then the most-watched competition, then the earliest. */
export function pickBigGames(list: FixtureWithTeams[], n: number) {
  return [...list].sort((a, b) => fixtureWeight(b) - fixtureWeight(a) || (RANK.get(a.competition_code ?? "") ?? 99) - (RANK.get(b.competition_code ?? "") ?? 99) || a.kickoff_at.localeCompare(b.kickoff_at)).slice(0, n);
}

export function useMyLeagues(enabled: boolean) {
  return useQuery({
    queryKey: ["my-leagues"],
    enabled,
    queryFn: async () => ((await supabase.rpc("my_leagues" as never)).data ?? []) as unknown as MyLeague[],
  });
}

/** "A, B and C" (Arabic: "A، B وC"). */
export const joinList = (l: string[], lang: string) => {
  if (l.length < 2) return l.join("");
  const [sep, and] = lang === "ar" ? ["، ", " و"] : [", ", " and "];
  return `${l.slice(0, -1).join(sep)}${and}${l[l.length - 1]}`;
};

export type MyLeagueComps = { name: string; code: string; competitions: string[] | null; created_at: string };

/** The competitions each of my leagues plays: a pick counts in every one of my leagues that plays its competition. */
export function useMyLeagueComps(enabled: boolean) {
  return useQuery({
    queryKey: ["my-league-comps"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => ((await supabase.rpc("my_league_comps" as never)).data ?? []) as unknown as MyLeagueComps[],
  });
}

/** My leagues a game counts in: same competition, and kick-off on or after the day the league started (as on the table). */
export const leaguesCountingFixture = (leagues: MyLeagueComps[] | undefined, f: Pick<FixtureWithTeams, "competition_code" | "kickoff_at">) =>
  (leagues ?? []).filter((l) => (!l.competitions || l.competitions.includes(f.competition_code ?? ""))
    && f.kickoff_at.slice(0, 10) >= new Date(l.created_at).toISOString().slice(0, 10));
