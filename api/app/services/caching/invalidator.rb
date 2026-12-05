# frozen_string_literal: true

module Caching
  # Busts read-through caches when domain data changes.
  module Invalidator
    module_function

    def event_changed!(event_id)
      %w[uk en].each { |locale| Store.delete('events', 'show', event_id, locale) }
      Store.delete_matched('events:index:*')
      Store.delete_matched('moderation:events:*')
      Store.delete_matched('moderation:event_revisions:*')
    end

    def organization_changed!(slug = nil)
      Store.delete('organizations', 'show', slug) if slug.present?
      Store.delete_matched('organizations:index:*')
      Store.delete_matched('moderation:organizations:*')
      Store.delete_matched('events:index:*')
      Store.delete_matched('events:show:*')
    end

    def category_changed!
      Store.delete_matched('categories:*')
    end

    def moderation_queues_changed!
      Store.delete_matched('moderation:*')
    end
  end
end
