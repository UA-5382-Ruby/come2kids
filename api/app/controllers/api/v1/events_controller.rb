# frozen_string_literal: true

module Api
  module V1
    class EventsController < ApplicationController
      skip_after_action :verify_authorized

      SORTABLE = { 'date' => 'events.start_at', 'created' => 'events.created_at' }.freeze
      FILTERABLE = {
        category_id: 'events.category_id',
        city: 'events.city',
        organization_id: 'events.organization_id'
      }.freeze

      def index
        apply_requested_locale
        cache_key = index_cache_key
        payload = Caching::Store.fetch('events', 'index', cache_key, expires_in: 45.seconds) do
          records, pagination = paginate_collection(
            Events::CatalogQuery.call(params, locale: requested_locale),
            sortable: SORTABLE,
            filterable: FILTERABLE,
            default_sort: 'date'
          )
          {
            data: Api::EventBlueprint.render_as_hash(records),
            pagination: pagination
          }
        end
        render json: payload
      end

      def show
        apply_requested_locale
        locale = requested_locale.to_s
        payload = Caching::Store.fetch('events', 'show', params[:id], locale, expires_in: 2.minutes) do
          event = public_scope.find_by(id: params[:id])
          raise Api::ApplicationError.new(code: Api::ErrorCodes::NOT_FOUND, message: I18n.t('errors.events.not_found')) if event.nil?

          Api::EventBlueprint.render_as_hash(event, view: :detail)
        end
        render json: payload
      end

      private

      def index_cache_key
        Digest::SHA256.hexdigest(
          [
            requested_locale,
            params[:page],
            params[:per_page],
            params[:sort],
            params[:category_id],
            params[:city],
            params[:organization_id],
            params[:q]
          ].map(&:to_s).join('|')
        )
      end

      def public_scope
        Events::CatalogQuery.call({}, locale: requested_locale)
      end

      def requested_locale
        params[:locale].presence || I18n.locale
      end

      def apply_requested_locale
        requested = params[:locale].presence
        return if requested.blank?

        locale = requested.to_sym
        I18n.locale = locale if I18n.available_locales.include?(locale)
      end
    end
  end
end
