# frozen_string_literal: true

require 'openssl'
require 'base64'

module Payments
  module Monobank
    # Verifies X-Sign ECDSA signatures using the cached merchant public key (Redis via Rails.cache).
    class SignatureVerifier
      CACHE_KEY = 'payments/monobank/public_key_pem'

      def initialize(client: ClientResolver.client)
        @client = client
      end

      def valid?(raw_body:, signature_base64:)
        return false if signature_base64.blank?

        verify_with(cached_pem, raw_body, signature_base64) ||
          verify_with(refresh_pem!, raw_body, signature_base64)
      rescue OpenSSL::PKey::PKeyError, ArgumentError
        false
      end

      private

      def cached_pem
        pem = Rails.cache.read(CACHE_KEY)
        if pem
          Payments::Log.info(msg: 'monobank_pubkey_cache_hit')
          pem
        else
          refresh_pem!
        end
      end

      def refresh_pem!
        Payments::Log.info(msg: 'monobank_pubkey_cache_refresh')
        pem = resolve_pem
        Rails.cache.write(CACHE_KEY, pem, expires_in: 1.hour)
        pem
      end

      def resolve_pem
        env_pem = ENV['MONOBANK_PUBLIC_KEY'].presence
        return env_pem if env_pem

        decode_api_key(@client.public_key.fetch('key'))
      end

      # monobank returns Base64(PEM); accept raw PEM too for local overrides.
      def decode_api_key(key)
        return key if key.include?('BEGIN')

        decoded = Base64.decode64(key)
        decoded.include?('BEGIN') ? decoded : key
      end

      def verify_with(pem, raw_body, signature_base64)
        key = OpenSSL::PKey::EC.new(pem)
        digest = OpenSSL::Digest.new('SHA256')
        signature = Base64.decode64(signature_base64)
        key.verify(digest, signature, raw_body)
      rescue OpenSSL::PKey::PKeyError, ArgumentError
        false
      end
    end
  end
end
