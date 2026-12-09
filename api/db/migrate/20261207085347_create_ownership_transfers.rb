# frozen_string_literal: true

class CreateOwnershipTransfers < ActiveRecord::Migration[8.1]
  def change
    create_table :ownership_transfers do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :from_user, null: false, foreign_key: { to_table: :users }
      t.references :to_user, null: false, foreign_key: { to_table: :users }
      t.string :status, limit: 20, null: false, default: 'pending'
      t.datetime :expires_at, null: false
      t.datetime :responded_at

      t.timestamps
    end

    add_index :ownership_transfers, :organization_id,
              unique: true, where: "(status = 'pending')",
              name: 'idx_ownership_transfers_one_pending_per_org'
    add_index :ownership_transfers, [ :to_user_id, :status ]
    add_check_constraint :ownership_transfers,
                         "status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired')",
                         name: 'chk_ownership_transfers_status'
  end
end
