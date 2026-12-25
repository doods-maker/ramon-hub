class Ramon::VigiaDeConversasJob < ApplicationJob
  queue_as :scheduled_jobs

  def perform
    Account.find_each do |account|
      Ramon::VigiaDeConversas.new(account).perform
    rescue StandardError => e
      Rails.logger.error("VigiaDeConversasJob: conta #{account.id} falhou (#{e.class})") # sem e.message (LGPD)
      ChatwootExceptionTracker.new(e, account: account).capture_exception
    end
  end
end
