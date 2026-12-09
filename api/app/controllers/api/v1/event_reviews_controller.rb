# frozen_string_literal: true

module Api
  module V1
    class EventReviewsController < ApplicationController
      before_action :authenticate_user!, except: [ :index ]

      def index
        authorize EventReview
        event = Event.find(params[:event_id])
        reviews, pagination = paginate_collection(
          event.event_reviews.includes(:user),
          sortable: { created_at: :created_at, rating: :rating },
          default_sort: :created_at
        )

        render_collection reviews, blueprint: Api::EventReviewBlueprint, pagination: pagination
      end

      def create
        authorize EventReview
        event = Event.find(params[:event_id])

        review = EventReviews::CreateService.new(
          user: current_user,
          event: event,
          rating: review_params[:rating],
          text: review_params[:text]
        ).call

        log_activity(action: 'review.create', result: 'success', entity: review)
        App::Log.info(component: 'reviews', msg: 'event_review_created', review_id: review.id, event_id: event.id)
        render_resource review, blueprint: Api::EventReviewBlueprint, status: :created
      rescue EventReviews::CreateService::AlreadyReviewedError => e
        App::Log.warn(component: 'reviews', msg: 'event_review_failed', reason: 'already_exists')
        render_error(code: 'REVIEW_ALREADY_EXISTS', message: e.message, status: :conflict)
      rescue EventReviews::CreateService::TicketRequiredError => e
        App::Log.warn(component: 'reviews', msg: 'event_review_failed', reason: 'ticket_required')
        render_error(code: 'TICKET_REQUIRED', message: e.message, status: :forbidden)
      rescue EventReviews::CreateService::EventNotEndedError => e
        App::Log.warn(component: 'reviews', msg: 'event_review_failed', reason: 'event_not_ended')
        render_error(code: 'EVENT_NOT_ENDED', message: e.message, status: :unprocessable_content)
      end

      def update
        review = EventReview.find(params[:id])
        authorize review

        review.update!(review_params)
        log_activity(action: 'review.update', result: 'success', entity: review)
        App::Log.info(component: 'reviews', msg: 'event_review_updated', review_id: review.id)
        render_resource review, blueprint: Api::EventReviewBlueprint
      end

      def destroy
        review = EventReview.find(params[:id])
        authorize review

        log_activity(action: 'review.delete', result: 'success', entity: review)
        App::Log.info(component: 'reviews', msg: 'event_review_deleted', review_id: review.id)
        review.destroy!
        head :no_content
      end

      private

      def review_params
        params.permit(:rating, :text)
      end
    end
  end
end
