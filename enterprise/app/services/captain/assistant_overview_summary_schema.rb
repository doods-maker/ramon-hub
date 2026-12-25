class Captain::AssistantOverviewSummarySchema < Schematist::Schema
  MAX_POINTS = 3

  array :points,
        description: 'The most decision-useful observations from the report. Return fewer than three when fewer genuinely stand out.' do
    string description: 'One sentence, at most 220 characters.' # FORK(ramon): o Claude recusa max_items, min_length e max_length
  end
end
