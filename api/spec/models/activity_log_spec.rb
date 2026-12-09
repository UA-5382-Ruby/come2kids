# frozen_string_literal: true

require "rails_helper"

RSpec.describe ActivityLog do
  describe "validations" do
    let(:valid_attributes) do
      {
        action: "user.login",
        result: "success",
        timestamp: Time.current.utc
      }
    end

    it "is valid with required attributes" do
      expect(described_class.new(valid_attributes)).to be_valid
    end

    it "is invalid without action" do
      log = described_class.new(valid_attributes.except(:action))

      expect(log).not_to be_valid
      expect(log.errors[:action]).to be_present
    end

    it "is invalid without timestamp" do
      log = described_class.new(valid_attributes.except(:timestamp))

      expect(log).not_to be_valid
      expect(log.errors[:timestamp]).to be_present
    end

    it "is invalid with unsupported result" do
      log = described_class.new(valid_attributes.merge(result: "pending"))

      expect(log).not_to be_valid
      expect(log.errors[:result]).to be_present
    end
  end
end
