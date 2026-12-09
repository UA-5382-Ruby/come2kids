# frozen_string_literal: true

class OwnershipTransferMailer < ApplicationMailer
  def requested(outbox)
    prepare(outbox)
    I18n.with_locale(@locale) do
      @organization_name = organization_name
      @from_name = full_name(@transfer.from_user)
      @expires = I18n.l(@transfer.expires_at.in_time_zone('Europe/Kyiv'), format: :long)
      mail(to: @user.email,
           subject: I18n.t('ownership_transfers.mail.requested.subject', organization: @organization_name))
    end
  end

  def accepted(outbox)
    prepare(outbox)
    I18n.with_locale(@locale) do
      @organization_name = organization_name
      @from_name = full_name(@transfer.from_user)
      @to_name = full_name(@transfer.to_user)
      mail(to: @user.email,
           subject: I18n.t('ownership_transfers.mail.accepted.subject', organization: @organization_name))
    end
  end

  def declined(outbox)
    prepare(outbox)
    I18n.with_locale(@locale) do
      @organization_name = organization_name
      @to_name = full_name(@transfer.to_user)
      mail(to: @user.email,
           subject: I18n.t('ownership_transfers.mail.declined.subject', organization: @organization_name))
    end
  end

  private

  def prepare(outbox)
    @transfer = OwnershipTransfer.includes(:from_user, :to_user).find(outbox.payload.fetch('ownership_transfer_id'))
    @user = User.find(outbox.payload.fetch('user_id'))
    @locale = @user.preferred_locale.presence || 'uk'
  end

  def organization_name
    translations = OrganizationTranslation.where(organization_id: @transfer.organization_id).to_a
    translation = translations.find { |t| t.locale == @locale.to_s } || translations.find { |t| t.locale == 'uk' }
    translation&.name.to_s
  end

  def full_name(user)
    "#{user.first_name} #{user.last_name}"
  end
end
