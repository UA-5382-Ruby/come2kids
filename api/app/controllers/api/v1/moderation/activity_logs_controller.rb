# frozen_string_literal: true

module Api
  module V1
    module Moderation
      # Search activity logs in MongoDB (FR-LOG-4).
      class ActivityLogsController < BaseController
        # GET /api/v1/moderation/activity-logs?user_id=1&action=user.login&from=...&to=...
        def index
          authorize [ :moderation, ActivityLog ]

          scope = filtered_scope
          page = query_integer(:page, default: DEFAULT_PAGE, minimum: 1)
          page_size = query_integer(:pageSize, default: DEFAULT_PAGE_SIZE, minimum: 1, maximum: MAX_PAGE_SIZE)

          total_count = scope.count
          records = scope.order_by(timestamp: :desc).skip((page - 1) * page_size).limit(page_size).to_a

          pagination = {
            page: page,
            pageSize: page_size,
            totalCount: total_count,
            totalPages: (total_count.to_f / page_size).ceil
          }

          render_collection(records, blueprint: Api::ActivityLogBlueprint, pagination: pagination)
        end

        private

        def filtered_scope
          scope = ActivityLog.all
          scope = scope.where(user_id: query_integer(:user_id, default: nil, minimum: 1)) if params[:user_id].present?
          action_filter = request.query_parameters['action']
          scope = scope.where(action: action_filter) if action_filter.present?
          scope = apply_date_filter(scope, :from, :gte)
          apply_date_filter(scope, :to, :lte)
        end

        def apply_date_filter(scope, param_name, operator)
          return scope if params[param_name].blank?

          time = parse_time(param_name, params[param_name])
          scope.where(:timestamp.public_send(operator) => time)
        end

        def parse_time(param_name, value)
          Time.iso8601(value.to_s)
        rescue ArgumentError
          invalid_query_parameter(param_name, 'must be a valid ISO 8601 timestamp')
        end
      end
    end
  end
end
