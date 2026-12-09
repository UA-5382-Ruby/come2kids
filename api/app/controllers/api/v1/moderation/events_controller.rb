# frozen_string_literal: true

module Api
  module V1
    module Moderation
      # Queue of new events and decisions on them (US-6.2).
      class EventsController < BaseController
        SORTABLE = { 'submitted_at' => :submitted_at, 'created_at' => :created_at, 'start_at' => :start_at }.freeze
        FILTERABLE = { organization_id: :organization_id, category_id: :category_id }.freeze

        # GET /api/v1/moderation/events?status=under_review
        def index
          authorize [ :moderation, Event ]
          status = queue_status(Event::STATUSES, default: 'under_review')
          cache_key = Digest::SHA256.hexdigest(
            [ status, params[:page], params[:per_page], params[:sort], params[:organization_id],
              params[:category_id] ].map(&:to_s).join('|')
          )
          payload = Caching::Store.fetch('moderation', 'events', cache_key, expires_in: 20.seconds) do
            relation = Event.includes(:event_translations, :created_by, organization: :organization_translations)
            records, pagination = paginate_collection(filter_by_status(relation, status),
                                                      sortable: SORTABLE, filterable: FILTERABLE)
            {
              data: Api::ModerationEventBlueprint.render_as_hash(records),
              pagination: pagination
            }
          end
          render json: payload
        end

        def approve
          decide('approved')
        end

        def reject
          decide('rejected')
        end

        private

        def decide(decision)
          event = Event.find(params[:id])
          authorize [ :moderation, event ], :decide?
          result = ::Moderation::DecideEvent.call(event: event, moderator: current_user, decision: decision,
                                                  reason: reason_param)
          if result.success?
            App::Log.info(component: 'moderation', msg: 'event_decision', event_id: event.id, decision: decision)
          else
            App::Log.warn(component: 'moderation', msg: 'event_decision_failed', event_id: event.id, decision: decision)
          end
          Caching::Invalidator.event_changed!(event.id)
          Caching::Invalidator.moderation_queues_changed!
          render_result(result, blueprint: Api::ModerationEventBlueprint)
        end
      end
    end
  end
end
