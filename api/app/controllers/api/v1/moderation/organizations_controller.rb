# frozen_string_literal: true

module Api
  module V1
    module Moderation
      # Organization queue and decisions (US-6.1), block and unblock (US-6.4).
      class OrganizationsController < BaseController
        SORTABLE = { 'created_at' => :created_at, 'updated_at' => :updated_at }.freeze

        before_action :load_organization, except: :index

        # GET /api/v1/moderation/organizations?status=pending_approval
        def index
          authorize [ :moderation, Organization ]
          status = queue_status(Organization::STATUSES, default: 'pending_approval',
                                                        aliases: { 'pending' => 'pending_approval' })
          cache_key = Digest::SHA256.hexdigest(
            [ status, params[:page], params[:per_page], params[:sort], params[:city] ].map(&:to_s).join('|')
          )
          payload = Caching::Store.fetch('moderation', 'organizations', cache_key, expires_in: 20.seconds) do
            relation = filter_by_status(Organization.includes(:organization_translations, :owner), status)
            records, pagination = paginate_collection(relation, sortable: SORTABLE, filterable: { city: :city })
            {
              data: Api::ModerationOrganizationBlueprint.render_as_hash(records),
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

        def block
          authorize [ :moderation, @organization ], :block?
          result = ::Moderation::BlockOrganization.call(organization: @organization,
                                                        moderator: current_user, reason: reason_param)
          log_moderation_org(result, 'block')
          render_organization(result)
        end

        def unblock
          authorize [ :moderation, @organization ], :block?
          result = ::Moderation::UnblockOrganization.call(organization: @organization,
                                                          moderator: current_user, reason: reason_param)
          log_moderation_org(result, 'unblock')
          render_organization(result)
        end

        private

        def load_organization
          @organization = Organization.find(params[:id])
        end

        def decide(decision)
          authorize [ :moderation, @organization ], :decide?
          result = ::Moderation::DecideOrganization.call(organization: @organization,
                                                         moderator: current_user,
                                                         decision: decision, reason: reason_param)
          log_moderation_org(result, decision)
          render_organization(result)
        end

        def log_moderation_org(result, decision)
          if result.success?
            App::Log.info(component: 'moderation', msg: 'organization_decision',
                          organization_id: @organization.id, decision: decision)
          else
            App::Log.warn(component: 'moderation', msg: 'organization_decision_failed',
                          organization_id: @organization.id, decision: decision)
          end
        end

        def render_organization(result)
          Caching::Invalidator.organization_changed!(@organization.slug)
          Caching::Invalidator.moderation_queues_changed!
          render_result(result, blueprint: Api::ModerationOrganizationBlueprint)
        end
      end
    end
  end
end
