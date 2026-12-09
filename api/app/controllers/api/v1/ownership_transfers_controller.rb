# frozen_string_literal: true

module Api
  module V1
    class OwnershipTransfersController < ApplicationController
      before_action :authenticate_user!

      def accept
        transfer = OwnershipTransfer.find(params[:id])
        authorize transfer, :accept?

        result = OwnershipTransfers::Accept.call(transfer_id: transfer.id, actor: current_user)
        raise result.failure if result.failure?

        render_resource result.value!, blueprint: Api::OwnershipTransferBlueprint
      end

      def decline
        transfer = OwnershipTransfer.find(params[:id])
        authorize transfer, :decline?

        result = OwnershipTransfers::Decline.call(transfer_id: transfer.id, actor: current_user)
        raise result.failure if result.failure?

        render_resource result.value!, blueprint: Api::OwnershipTransferBlueprint
      end

      def destroy
        transfer = OwnershipTransfer.find(params[:id])
        authorize transfer, :cancel?

        result = OwnershipTransfers::Cancel.call(transfer_id: transfer.id, actor: current_user)
        raise result.failure if result.failure?

        head :no_content
      end
    end
  end
end
