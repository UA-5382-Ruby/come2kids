# frozen_string_literal: true

class CreatePayments < ActiveRecord::Migration[8.1]
  def change
    create_table :payments do |t|
      t.references :order, null: false, foreign_key: true
      t.string :provider, null: false, default: 'monobank'
      t.string :invoice_id, null: false
      t.string :page_url, null: false
      t.integer :amount, null: false
      t.string :currency, null: false, default: '980'
      t.string :status, null: false, default: 'created'
      t.string :err_code
      t.string :failure_reason
      t.datetime :remote_modified_at
      t.jsonb :last_webhook_payload

      t.timestamps
    end

    add_index :payments, :invoice_id, unique: true
    add_check_constraint :payments, 'amount >= 0', name: 'chk_payments_amount_non_negative'
    add_check_constraint :payments,
                         "status IN ('created', 'processing', 'success', 'failure', 'expired')",
                         name: 'chk_payments_status'
  end
end
