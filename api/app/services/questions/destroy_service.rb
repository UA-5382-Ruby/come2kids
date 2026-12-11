# frozen_string_literal: true

module Questions
  class DestroyService
    include Dry::Monads[:result]

    def self.call(...)
      new(...).call
    end

    def initialize(actor:, question:)
      @actor = actor
      @question = question
    end

    def call
      unless @question.author_id == @actor.id
        return Failure(Api::ApplicationError.new(
                         code: Api::ErrorCodes::FORBIDDEN,
                         message: I18n.t('errors.questions.delete_forbidden')
                       ))
      end

      @question.destroy!
      Success(true)
    end
  end
end
