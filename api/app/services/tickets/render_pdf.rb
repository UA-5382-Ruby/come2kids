# frozen_string_literal: true

module Tickets
  class RenderPdf
    include Dry::Monads[:result]

    FONT = Rails.root.join('app/assets/fonts/DejaVuSans.ttf').to_s
    BRAND = '7C3AED'
    ACCENT = 'E879F9'
    CREAM = 'F7F3EE'
    INK = '1A1208'
    MUTED = '6B6257'
    SUCCESS = '15803D'
    DANGER = 'DC2626'
    WHITE = 'FFFFFF'
    STATUS_COLORS = { 'valid' => SUCCESS, 'used' => MUTED, 'cancelled' => DANGER }.freeze

    def self.call(ticket)
      new(ticket).call
    end

    def initialize(ticket)
      @ticket = ticket
      @locale = ticket.user.preferred_locale.presence || 'uk'
    end

    def call
      Success(build_pdf)
    rescue StandardError => e
      Failure(e)
    end

    private

    def build_pdf
      I18n.with_locale(@locale) do
        pdf = Prawn::Document.new(page_size: 'A4', margin: 40)
        pdf.font_families.update('DejaVuSans' => { normal: FONT, bold: FONT, italic: FONT, bold_italic: FONT })
        pdf.font 'DejaVuSans'
        draw_background(pdf)
        draw_header_band(pdf)
        draw_details(pdf)
        draw_code_and_qr(pdf)
        draw_footer_band(pdf)
        pdf.render
      end
    end

    def draw_background(pdf)
      pdf.canvas do
        pdf.fill_color CREAM
        pdf.fill_rectangle [ 0, pdf.bounds.top ], pdf.bounds.width, pdf.bounds.height
      end
    end

    def draw_header_band(pdf)
      pdf.canvas do
        top = pdf.bounds.top
        width = pdf.bounds.width
        pdf.fill_color BRAND
        pdf.fill_rectangle [ 0, top ], width, 90
        draw_wordmark(pdf, top)
        draw_status_chip(pdf, top, width)
        pdf.fill_color WHITE
        pdf.text_box I18n.t('tickets.pdf.title'), at: [ width - 260, top - 42 ], width: 220, height: 26,
                     size: 12, align: :right, valign: :center
      end
    end

    def draw_wordmark(pdf, top)
      pdf.bounding_box([ 40, top - 30 ], width: 220, height: 30) do
        pdf.formatted_text [
          { text: 'come', color: WHITE, size: 22, styles: [ :bold ] },
          { text: '2', color: ACCENT, size: 22, styles: [ :bold ] },
          { text: 'kids', color: WHITE, size: 22, styles: [ :bold ] }
        ], valign: :center
      end
    end

    def draw_status_chip(pdf, top, width)
      label = I18n.t("tickets.pdf.status_#{@ticket.status}")
      chip_width = pdf.width_of(label, size: 9) + 16
      x = width - 40 - chip_width
      y = top - 12
      pdf.fill_color STATUS_COLORS.fetch(@ticket.status)
      pdf.fill_rounded_rectangle [ x, y ], chip_width, 20, 10
      pdf.fill_color WHITE
      pdf.text_box label, at: [ x, y ], width: chip_width, height: 20, size: 9, style: :bold,
                   align: :center, valign: :center
    end

    def draw_details(pdf)
      pdf.move_down 74
      pdf.fill_color INK
      pdf.text event_title, size: 18, style: :bold
      pdf.move_down 14
      row(pdf, 'date', event_time)
      row(pdf, 'location', location_text)
      draw_ticket_type_chip(pdf)
      row(pdf, 'holder', "#{@ticket.user.first_name} #{@ticket.user.last_name}")
      pdf.move_down 4
      draw_separator(pdf)
    end

    def row(pdf, key, value)
      pdf.fill_color MUTED
      pdf.text I18n.t("tickets.pdf.#{key}"), size: 9
      pdf.move_down 2
      pdf.fill_color INK
      pdf.text value, size: 12
      pdf.move_down 10
    end

    def draw_ticket_type_chip(pdf)
      pdf.fill_color MUTED
      pdf.text I18n.t('tickets.pdf.ticket_type'), size: 9
      pdf.move_down 4
      name = @ticket.ticket_type.name
      chip_width = pdf.width_of(name, size: 10) + 16
      pdf.fill_color ACCENT
      pdf.transparent(0.18) do
        pdf.fill_rounded_rectangle [ 0, pdf.cursor ], chip_width, 20, 10
      end
      pdf.fill_color INK
      pdf.text_box name, at: [ 0, pdf.cursor ], width: chip_width, height: 20, size: 10,
                   align: :center, valign: :center
      pdf.move_down 30
    end

    def draw_separator(pdf)
      pdf.stroke_color ACCENT
      pdf.dash(4, space: 3)
      pdf.stroke_horizontal_line 0, pdf.bounds.width
      pdf.undash
      pdf.move_down 16
    end

    def draw_code_and_qr(pdf)
      pdf.fill_color MUTED
      pdf.text I18n.t('tickets.pdf.code'), size: 9, align: :center
      pdf.move_down 4
      pdf.fill_color INK
      pdf.text @ticket.code, size: 16, style: :bold, align: :center
      pdf.move_down 12
      draw_qr_frame(pdf)
      pdf.move_down 6
      pdf.fill_color MUTED
      pdf.text I18n.t('tickets.pdf.scan_hint'), size: 9, align: :center
    end

    def draw_qr_frame(pdf)
      frame = 170
      qr = Tickets::RenderQr.call(@ticket, format: 'png')
      x = (pdf.bounds.width - frame) / 2
      pdf.bounding_box([ x, pdf.cursor ], width: frame, height: frame) do
        pdf.fill_color WHITE
        pdf.fill_rounded_rectangle [ 0, frame ], frame, frame, 10
        pdf.stroke_color ACCENT
        pdf.stroke_rounded_rectangle [ 0, frame ], frame, frame, 10
        pdf.image StringIO.new(qr.value!), width: 150, position: :center, vposition: :center
      end
    end

    def draw_footer_band(pdf)
      pdf.canvas do
        width = pdf.bounds.width
        pdf.fill_color BRAND
        pdf.fill_rectangle [ 0, 60 ], width, 60
        pdf.fill_color WHITE
        pdf.text_box I18n.t('tickets.pdf.entrance_hint'), at: [ 40, 46 ], width: width - 80, height: 20,
                     size: 12, align: :center, valign: :center
        pdf.fill_color ACCENT
        pdf.text_box I18n.t('tickets.pdf.brand_tagline'), at: [ 40, 24 ], width: width - 80, height: 16,
                     size: 8, align: :center, valign: :center
      end
    end

    def event_title
      translations = @ticket.event.event_translations
      translation = translations.find { |t| t.locale == @locale.to_s } || translations.find { |t| t.locale == 'uk' }
      translation&.title.to_s
    end

    def event_time
      event = @ticket.event
      I18n.l(event.start_at.in_time_zone(event.time_zone), format: :long)
    end

    def location_text
      event = @ticket.event
      return event.online_url.to_s if event.location_type == 'online'

      [ event.address, event.city ].compact_blank.join(', ')
    end
  end
end
