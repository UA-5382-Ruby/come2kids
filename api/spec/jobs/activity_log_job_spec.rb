# frozen_string_literal: true

require "rails_helper"

RSpec.describe ActivityLogJob do
  describe "#perform" do
    it "delegates to ActivityLogs::Writer with symbolized keys" do
      allow(ActivityLogs::Writer).to receive(:call).and_return(Dry::Monads::Success(instance_double(ActivityLog)))

      described_class.new.perform("action" => "user.login", "result" => "success")

      expect(ActivityLogs::Writer).to have_received(:call).with(action: "user.login", result: "success")
    end

    it "logs an error when Writer returns Failure" do
      allow(ActivityLogs::Writer).to receive(:call).and_return(Dry::Monads::Failure(StandardError.new("mongo down")))
      allow(Rails.logger).to receive(:error)

      described_class.new.perform("action" => "user.login", "result" => "success")

      expect(Rails.logger).to have_received(:error).with(/activity log write failed: mongo down/)
    end
  end
end
