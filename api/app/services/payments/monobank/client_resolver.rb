# frozen_string_literal: true

module Payments
  module Monobank
    # Resolves the monobank client for the current process. Specs can swap it.
    module ClientResolver
      module_function

      def client
        Thread.current[:monobank_client] || default_client
      end

      def use(client)
        Thread.current[:monobank_client] = client
      end

      def reset!
        Thread.current[:monobank_client] = nil
      end

      def default_client
        @default_client ||= Client.new
      end
      private_class_method :default_client
    end
  end
end
