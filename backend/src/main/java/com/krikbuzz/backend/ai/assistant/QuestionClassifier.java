package com.krikbuzz.backend.ai.assistant;

import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class QuestionClassifier {

    public enum Intent {
        TOP_SCORER,
        BEST_BOWLER,
        MOST_SIXES,
        CURRENT_SCORE,
        WICKETS,
        RUN_RATE,
        LAST_OVER,
        OVERS_REMAINING,
        TARGET_REQUIRED,
        EXTRAS,
        RECENT_BALLS,
        PREVIOUS_MATCHES,
        OUT_OF_SCOPE
    }

    public Intent classify(String question) {
        if (question == null || question.isBlank()) return Intent.OUT_OF_SCOPE;
        String q = question.toLowerCase(Locale.ROOT).trim();

        // Explicit speculative / non-match questions must be refused honestly
        if (q.contains("world cup") || q.contains("next year") || q.contains("who will win the tournament")
                || q.contains("weather tomorrow") || q.contains("prime minister") || q.contains("stock price")
                || q.contains("bitcoin") || q.contains("salary") || q.contains("net worth")
                || q.contains("married") || q.contains("girlfriend") || q.contains("age of")) {
            return Intent.OUT_OF_SCOPE;
        }

        if (q.contains("top scorer") || q.contains("most runs") || q.contains("highest scorer") || q.contains("leading scorer")) {
            return Intent.TOP_SCORER;
        }
        if (q.contains("sixes") || q.contains("most six") || q.contains("maximum six") || q.contains("6s")) {
            return Intent.MOST_SIXES;
        }
        if (q.contains("best bowler") || q.contains("most wickets") || q.contains("top bowler") || q.contains("leading wicket")) {
            return Intent.BEST_BOWLER;
        }
        if (q.contains("last over") || q.contains("previous over") || q.contains("recent over")) {
            return Intent.LAST_OVER;
        }
        if (q.contains("recent ball") || q.contains("last ball") || q.contains("last 6 ball")) {
            return Intent.RECENT_BALLS;
        }
        if (q.contains("extra") || q.contains("wide") || q.contains("no ball") || q.contains("no-ball")) {
            return Intent.EXTRAS;
        }
        if (q.contains("target") || q.contains("required run rate") || q.contains("need to win") || q.contains("chase")) {
            return Intent.TARGET_REQUIRED;
        }
        if (q.contains("overs remaining") || q.contains("balls remaining") || q.contains("overs left") || q.contains("balls left")) {
            return Intent.OVERS_REMAINING;
        }
        if (q.contains("run rate") || q.contains("scoring rate") || q.contains("crr")) {
            return Intent.RUN_RATE;
        }
        if (q.contains("wicket") || q.contains("how many out")) {
            return Intent.WICKETS;
        }
        if (q.contains("previous match") || q.contains("history") || q.contains("head to head") || q.contains("head-to-head")) {
            return Intent.PREVIOUS_MATCHES;
        }
        if (q.contains("score") || q.contains("status") || q.contains("summary") || q.contains("how is the match")) {
            return Intent.CURRENT_SCORE;
        }
        return Intent.OUT_OF_SCOPE;
    }
}
