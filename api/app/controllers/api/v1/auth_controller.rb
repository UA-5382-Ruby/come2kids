# frozen_string_literal: true

module Api
  module V1
    class AuthController < ApplicationController
      rate_limit to: 5, within: 1.minute, only: :login, name: 'login-by-email',
        by: -> { "#{request.remote_ip}:#{params[:email].to_s.strip.downcase}" },
        with: -> { render_too_many_requests }
      rate_limit to: 20, within: 1.minute, only: :login, name: 'login-by-ip',
        with: -> { render_too_many_requests }

      skip_after_action :verify_authorized

      def login
        email = params[:email].to_s.strip.downcase
        password = params[:password].to_s
        return render_missing_credentials(email, password) if email.blank? || password.blank?

        user = User.authenticate_by(email: email, password: password)
        unless account_usable?(user)
          log_activity(action: 'user.login', result: 'failure', user: nil, metadata: { reason: 'invalid_credentials' })
          App::Log.warn(component: 'auth', msg: 'login_failed', reason: 'invalid_credentials')
          return render_error(code: Api::ErrorCodes::INVALID_CREDENTIALS, message: 'Invalid email or password', status: :unauthorized)
        end

        unless user.is_email_confirmed?
          log_activity(action: 'user.login', result: 'failure', user: user, entity: user, metadata: { reason: 'email_not_confirmed' })
          App::Log.warn(component: 'auth', msg: 'login_failed', reason: 'email_not_confirmed', user_id: user.id)
          return render_error(code: Api::ErrorCodes::EMAIL_NOT_CONFIRMED, message: 'Please confirm your email first', status: :forbidden)
        end

        if user.blocked?
          log_activity(action: 'user.login', result: 'failure', user: user, entity: user, metadata: { reason: 'user_blocked' })
          App::Log.warn(component: 'auth', msg: 'login_failed', reason: 'user_blocked', user_id: user.id)
          return render_user_blocked(user, appeal_token: JwtService.encode_appeal(user))
        end

        log_activity(action: 'user.login', result: 'success', user: user, entity: user)
        App::Log.info(component: 'auth', msg: 'login_ok', user_id: user.id)
        render json: {
          access_token: JwtService.encode(user),
          token_type: 'Bearer',
          expires_in: JwtService::ACCESS_TTL.to_i
        }, status: :ok
      end

      private

      def render_missing_credentials(email, password)
        details = []
        details << { field: 'email', message: "can't be blank" } if email.blank?
        details << { field: 'password', message: "can't be blank" } if password.blank?
        render_error(code: Api::ErrorCodes::VALIDATION_FAILED, message: 'Email and password are required',
          status: :unprocessable_content, details: details)
      end

      def render_too_many_requests
        render_error(code: Api::ErrorCodes::TOO_MANY_REQUESTS, message: 'Too many attempts, please try again later',
          status: :too_many_requests)
      end
    end
  end
end
