# frozen_string_literal: true

module Api
  module V1
    module Organizations
      class OwnershipTransfersController < ApplicationController
        before_action :authenticate_user!

        def create
          organization = Organization.find(params[:organization_id])
          authorize OwnershipTransfer.new(organization: organization), :create?

          result = OwnershipTransfers::Create.call(
            organization_id: organization.id, actor: current_user, email: params.require(:email)
          )
          raise result.failure if result.failure?

          render json: { data: Api::OwnershipTransferBlueprint.render_as_hash(result.value!) }, status: :created
        end
      end
    end
  end
end
