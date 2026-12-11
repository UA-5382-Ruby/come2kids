# frozen_string_literal: true

module EventReviews
  class CreateService
    class EventNotEndedError < StandardError; end
    class TicketRequiredError < StandardError; end
    class AlreadyReviewedError < StandardError; end

    ELIGIBLE_TICKET_STATUSES = %w[valid used].freeze

    def initialize(user:, event:, rating:, text: nil)
      @user = user
      @event = event
      @rating = rating
      @text = text
    end

    def call
      ensure_event_ended!
      ensure_user_has_ticket!
      ensure_not_already_reviewed!

      EventReview.create!(
        user: @user,
        event: @event,
        rating: @rating,
        text: @text
      )
    end

    private

    def ensure_event_ended!
      return if @event.end_at.present? && @event.end_at < Time.current

      raise EventNotEndedError, I18n.t('errors.event_reviews.event_not_ended')
    end

    def ensure_user_has_ticket!
      has_ticket = Ticket.exists?(
        user: @user,
        event: @event,
        status: ELIGIBLE_TICKET_STATUSES
      )
      return if has_ticket

      raise TicketRequiredError, I18n.t('errors.event_reviews.ticket_required')
    end

    def ensure_not_already_reviewed!
      return unless EventReview.exists?(user: @user, event: @event)

      raise AlreadyReviewedError, I18n.t('errors.event_reviews.already_reviewed')
    end
  end
end
