# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Caching::Store do
  before { Rails.cache.clear }

  it 'fetches and caches a value under a namespaced key' do
    calls = 0
    2.times do
      described_class.fetch('categories', 'uk', expires_in: 1.minute) do
        calls += 1
        { data: [ 'a' ] }
      end
    end

    expect(calls).to eq(1)
    expect(Rails.cache.read(described_class.key(%w[categories uk]))).to eq({ data: [ 'a' ] })
  end

  it 'deletes matched keys on invalidation patterns' do
    described_class.fetch('events', 'index', 'abc', expires_in: 1.minute) { 1 }
    described_class.fetch('events', 'show', '1', 'uk', expires_in: 1.minute) { 2 }

    Caching::Invalidator.event_changed!(1)

    expect(Rails.cache.read(described_class.key(%w[events index abc]))).to be_nil
    expect(Rails.cache.read(described_class.key(%w[events show 1 uk]))).to be_nil
  end
end
