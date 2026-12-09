# frozen_string_literal: true

module Api
  module V1
    # Own profile of the current user (US-2.5): GET and PUT /api/v1/users/me. Email cannot be changed.
    class UsersController < ApplicationController
      before_action :authenticate_user!
      skip_after_action :verify_authorized, raise: false

      def show
        render json: profile_data
      end

      def update
        if current_user.update(user_params)
          log_activity(
            action: 'user.profile_update',
            result: 'success',
            entity: current_user,
            metadata: { changed_fields: current_user.previous_changes.keys - [ 'updated_at' ] }
          )
          render json: profile_data
        else
          log_activity(action: 'user.profile_update', result: 'failure', entity: current_user)
          render json: { errors: current_user.errors.full_messages },
                status: :unprocessable_content
        end
      end

      private

      def user_params
        params.require(:user).permit(
          :avatar,
          :first_name,
          :last_name,
          :phone,
          :birth_date,
          :city,
          :preferred_locale
        )
      end

      def profile_data
        current_user.as_json(
          only: [
            :id,
            :email,
            :first_name,
            :last_name,
            :phone,
            :birth_date,
            :avatar_url,
            :city,
            :preferred_locale
          ]
        )
      end
    end
  end
end
