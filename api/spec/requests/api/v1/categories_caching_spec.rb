# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'GET /api/v1/categories caching', type: :request do
  before { Rails.cache.clear }

  it 'writes the categories payload into Rails.cache' do
    create(:category)

    get '/api/v1/categories', params: { locale: 'uk' }
    expect(response).to have_http_status(:ok)

    cached = Rails.cache.read(Caching::Store.key(%w[categories uk]))
    expect(cached).to be_a(Hash)
    expect(cached[:data] || cached['data']).to be_present

    first_body = response.body
    get '/api/v1/categories', params: { locale: 'uk' }
    expect(response.body).to eq(first_body)
  end

  it 'busts the cache when a category changes' do
    category = create(:category)
    get '/api/v1/categories', params: { locale: 'uk' }
    expect(Rails.cache.read(Caching::Store.key(%w[categories uk]))).to be_present

    category.update!(name_uk: 'Нова')
    expect(Rails.cache.read(Caching::Store.key(%w[categories uk]))).to be_nil
  end
end
