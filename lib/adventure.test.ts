import { describe, expect, it } from "vitest";
import { areasForGrade, buildAdventurePath, prerequisitesOf, topicStars } from "@/lib/adventure";
import { TOPICS, getTopicById, getTopicsForGrade } from "@/lib/curriculum/topics";
import { buildTopicProgress } from "@/lib/dashboard";
import type { ScoreRecord } from "@/types/problem";

function score(topicId: string, correct: number, total: number, grade: ScoreRecord["grade"] = 3): ScoreRecord {
  return {
    id: `s-${Math.random().toString(36).slice(2, 8)}`,
    topicId,
    grade,
    difficulty: "easy",
    correct,
    total,
    percent: Math.round((correct / total) * 100),
    finishedAt: Date.now(),
  };
}

function progressOf(topicId: string, scores: ScoreRecord[]) {
  return buildTopicProgress(scores, []).find((p) => p.topicId === topicId)!;
}

describe("topic map data", () => {
  it("gives every topic a short symbol and valid prerequisites without cycles", () => {
    for (const topic of TOPICS) {
      expect(topic.symbol.length, topic.id).toBeGreaterThan(0);
      expect(topic.symbol.length, topic.id).toBeLessThanOrEqual(3);
      for (const id of topic.requires ?? []) expect(getTopicById(id), `${topic.id} → ${id}`).toBeDefined();
    }
    const visiting = new Set<string>();
    const done = new Set<string>();
    function visit(id: string) {
      if (done.has(id)) return;
      expect(visiting.has(id), `cycle at ${id}`).toBe(false);
      visiting.add(id);
      for (const r of getTopicById(id)?.requires ?? []) visit(r);
      visiting.delete(id);
      done.add(id);
    }
    TOPICS.forEach((t) => visit(t.id));
  });

  it("lists prerequisites by name", () => {
    expect(prerequisitesOf("division").map((t) => t.id)).toEqual(["multiplication"]);
    expect(prerequisitesOf("addition")).toEqual([]);
  });
});

describe("stars", () => {
  it("maps practice records to 0-3 stars", () => {
    expect(topicStars(progressOf("addition", []))).toBe(0);
    expect(topicStars(progressOf("addition", [score("addition", 3, 10)]))).toBe(1);
    expect(topicStars(progressOf("addition", [score("addition", 8, 10)]))).toBe(2);
    expect(topicStars(progressOf("addition", [score("addition", 10, 10)]))).toBe(2); // 한 세트만으로는 별 3개가 아님
    expect(topicStars(progressOf("addition", [score("addition", 10, 10), score("addition", 9, 10)]))).toBe(3);
  });
});

describe("adventure path", () => {
  it("shows the grade's topics for the area in curriculum order", () => {
    const nodes = buildAdventurePath(3, "number", [], []);
    const expected = getTopicsForGrade(3).filter((t) => t.area === "number").map((t) => t.id);
    expect(nodes.map((n) => n.topic.id)).toEqual(expected);
    expect(nodes[0].isCurrent).toBe(true);
    expect(nodes.filter((n) => n.isCurrent)).toHaveLength(1);
  });

  it("marks the first topic under two stars as the current stop", () => {
    const scores = [score("addition", 9, 10), score("subtraction", 8, 10)];
    const nodes = buildAdventurePath(3, "number", scores, []);
    expect(nodes.find((n) => n.isCurrent)?.topic.id).toBe("multiplication");
  });

  it("counts stars only from the same grade", () => {
    const nodes = buildAdventurePath(3, "number", [score("addition", 10, 10, 1), score("addition", 10, 10, 1)], []);
    expect(nodes.find((n) => n.topic.id === "addition")?.stars).toBe(0);
  });

  it("only offers areas that have topics in the grade", () => {
    expect(areasForGrade(1)).toEqual(["number", "relation", "geometry"]);
    expect(areasForGrade(5)).toEqual(["number", "relation", "geometry", "data"]);
  });
});
