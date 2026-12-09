# frozen_string_literal: true

require "rails_helper"

RSpec.describe ActivityLogs::LogService do
  describe ".call" do
    it "enqueues ActivityLogJob with stringified keys and ISO timestamp" do
      allow(ActivityLogJob).to receive(:perform_later)

      result = described_class.call(
        action: "user.login",
        result: "success",
        user_id: 42,
      )

      expect(result).to be(true)
      expect(ActivityLogJob).to have_received(:perform_later).with(
        hash_including(
          "action" => "user.login",
          "result" => "success",
          "user_id" => 42,
          "timestamp" => a_string_matching(/\A\d{4}-\d{2}-\d{2}T/),
        ),
      )
    end

    it "swallows queue errors and returns false" do
      allow(ActivityLogJob).to receive(:perform_later).and_raise(StandardError, "redis down")
      allow(Rails.logger).to receive(:error)

      result = described_class.call(action: "user.login", result: "success")

      expect(result).to be(false)
      expect(Rails.logger).to have_received(:error).with(/failed to enqueue log: StandardError: redis down/)
    end
  end
end
