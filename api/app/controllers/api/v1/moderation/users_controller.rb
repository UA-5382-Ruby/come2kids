# frozen_string_literal: true

module Api
  module V1
    module Moderation
      # Block and unblock users (US-6.3).
      class UsersController < BaseController
        before_action :load_user

        def block
          authorize [ :moderation, @user ], :block?
          result = ::Moderation::BlockUser.call(user: @user, moderator: current_user, reason: reason_param)
          log_user_moderation(result, 'block')
          render_result(result, blueprint: Api::ModerationUserBlueprint)
        end

        def unblock
          authorize [ :moderation, @user ], :block?
          result = ::Moderation::UnblockUser.call(user: @user, moderator: current_user, reason: reason_param)
          log_user_moderation(result, 'unblock')
          render_result(result, blueprint: Api::ModerationUserBlueprint)
        end

        private

        def load_user
          @user = User.find(params[:id])
        end

        def log_user_moderation(result, decision)
          if result.success?
            App::Log.info(component: 'moderation', msg: 'user_decision', user_id: @user.id, decision: decision)
          else
            App::Log.warn(component: 'moderation', msg: 'user_decision_failed', user_id: @user.id, decision: decision)
          end
        end
      end
    end
  end
end
