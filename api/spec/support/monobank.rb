# frozen_string_literal: true

RSpec.configure do |config|
  config.before do
    ENV['MONOBANK_TOKEN'] ||= 'test-token'
    ENV['MONOBANK_API_BASE_URL'] ||= 'https://api.monobank.test'
    ENV['MONOBANK_REDIRECT_URL'] ||= 'http://localhost:5173/orders/payment-result'
    ENV['MONOBANK_WEBHOOK_URL'] ||= 'http://localhost:3000/api/v1/payments/monobank/webhook'
    ENV.delete('MONOBANK_PUBLIC_KEY')
  end

  config.around do |example|
    fake = Payments::Monobank::FakeClient.new
    Payments::Monobank::ClientResolver.use(fake)
    example.metadata[:monobank_fake] = fake
    example.run
  ensure
    Payments::Monobank::ClientResolver.reset!
  end
end
