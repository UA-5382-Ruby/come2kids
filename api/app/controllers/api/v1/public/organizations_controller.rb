# frozen_string_literal: true

module Api
  module V1
    module Public
      class OrganizationsController < ApplicationController
        skip_after_action :verify_authorized
        before_action :set_locale

        def index
          cache_key = Digest::SHA256.hexdigest(
            [ I18n.locale, params[:search], limit_param, offset_param ].map(&:to_s).join('|')
          )
          payload = Caching::Store.fetch('organizations', 'index', cache_key, expires_in: 2.minutes) do
            organizations = Organization.publicly_visible
                                        .includes(:organization_translations)

            organizations = apply_search(organizations) if params[:search].present?

            organizations = organizations.order(created_at: :desc)
                                         .limit(limit_param)
                                         .offset(offset_param)

            JSON.parse(
              Api::Public::OrganizationBlueprint.render(
                organizations,
                root: :organizations,
                meta: { total: Organization.publicly_visible.count }
              )
            )
          end
          render json: payload
        end

        def show
          payload = Caching::Store.fetch('organizations', 'show', params[:id], I18n.locale, expires_in: 2.minutes) do
            organization = Organization.publicly_visible.find_by(slug: params[:id])
            next nil unless organization

            JSON.parse(
              Api::Public::OrganizationBlueprint.render(
                organization,
                root: :organization
              )
            )
          end

          if payload
            render json: payload
          else
            render json: { code: 'NOT_FOUND', message: I18n.t('errors.not_found', default: 'Not found') },
                   status: :not_found
          end
        end

        private

        def set_locale
          locale = params[:locale] || request.headers['Accept-Language']&.split(',')&.first&.strip
          I18n.locale = %i[uk en].include?(locale&.to_sym) ? locale.to_sym : :uk
        end

        def apply_search(scope)
          search_term = "%#{params[:search].strip}%"
          locale = I18n.locale.to_s

          scope.joins(:organization_translations)
               .where(
                 'organization_translations.locale = ? AND organization_translations.name ILIKE ?',
                 locale, search_term
               )
               .or(
                 scope.joins(:organization_translations)
                      .where(
                        "organization_translations.locale = 'uk' AND organization_translations.name ILIKE ?",
                        search_term
                      )
               )
               .distinct
        end

        def limit_param
          [ (params[:limit] || 20).to_i, 100 ].min
        end

        def offset_param
          (params[:offset] || 0).to_i
        end
      end
    end
  end
end
