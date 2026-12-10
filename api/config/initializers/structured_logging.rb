# frozen_string_literal: true

Rails.application.config.after_initialize do
  if Rails.env.production? || ENV['JSON_LOGS'] == 'true'
    Rails.logger.formatter = App::JsonLogFormatter.new
  end
end
