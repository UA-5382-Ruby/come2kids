# frozen_string_literal: true

if Rails.env.production? || ENV['JSON_LOGS'] == 'true'
  Rails.logger.formatter = App::JsonLogFormatter.new
end
