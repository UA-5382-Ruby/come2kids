# frozen_string_literal: true

module Tickets
  class CheckIn
    include Dry::Monads[:result]

    def self.call(event:, token:, user:)
      new(event: event, token: token, user: user).call
    end

    def initialize(event:, token:, user:)
      @event = event
      @token = token.to_s
      @user = user
    end

    def call
      problem = precheck
      return Failure(problem) if problem

      claim
    end

    private

    def precheck
      return error(Api::ErrorCodes::BAD_REQUEST, I18n.t('errors.tickets.qr_token_required')) if @token.blank?

      @ticket = Ticket.find_by(qr_token: @token, event_id: @event.id) ||
                Ticket.find_by(code: @token, event_id: @event.id)
      return error(Api::ErrorCodes::NOT_FOUND, I18n.t('errors.tickets.not_found_for_event')) if @ticket.nil?
      return error(Api::ErrorCodes::INVALID_STATUS_TRANSITION, I18n.t('errors.tickets.event_cancelled')) if event_cancelled?
      return error(Api::ErrorCodes::INVALID_STATUS_TRANSITION, I18n.t('errors.tickets.ticket_cancelled')) if @ticket.status_cancelled?

      nil
    end

    def claim
      changed = Ticket.where(id: @ticket.id, status: 'valid').update_all(
        status: 'used', used_at: Time.current, checked_in_by_id: @user.id, updated_at: Time.current
      )
      return Failure(error(Api::ErrorCodes::CONFLICT, I18n.t('errors.tickets.already_used'))) if changed.zero?

      Success(@ticket.reload)
    end

    def event_cancelled?
      @event.status.to_s.start_with?('cancelled')
    end

    def error(code, message)
      Api::ApplicationError.new(code: code, message: message)
    end
  end
end
