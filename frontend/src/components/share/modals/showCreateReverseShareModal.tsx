import {
  Button,
  Checkbox,
  Grid,
  Group,
  NumberInput,
  Select,
  Stack,
  Switch,
  TagsInput,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { yupResolver } from "../../../utils/yupResolver";
import { useModals } from "@mantine/modals";
import { ModalsContextProps } from "../../../types/modals.type";
import dayjs, { ManipulateType } from "dayjs";
import { useState } from "react";
import { FormattedMessage } from "react-intl";
import * as yup from "yup";
import useTranslate, {
  translateOutsideContext,
} from "../../../hooks/useTranslate.hook";
import shareService from "../../../services/share.service";
import { Timespan } from "../../../types/timespan.type";
import { getExpirationPreview } from "../../../utils/date.util";
import toast from "../../../utils/toast.util";
import FileSizeInput from "../../core/FileSizeInput";
import showCompletedReverseShareModal from "./showCompletedReverseShareModal";

const showCreateReverseShareModal = (
  modals: ModalsContextProps,
  showSendEmailNotificationOption: boolean,
  maxExpiration: Timespan,
  maxShareSize: number,
  getReverseShares: () => void,
) => {
  const t = translateOutsideContext();
  return modals.openModal({
    title: t("account.reverseShares.modal.title"),
    children: (
      <Body
        showSendEmailNotificationOption={showSendEmailNotificationOption}
        getReverseShares={getReverseShares}
        maxExpiration={maxExpiration}
        maxShareSize={maxShareSize}
      />
    ),
  });
};

const Body = ({
  getReverseShares,
  showSendEmailNotificationOption,
  maxExpiration,
  maxShareSize,
}: {
  getReverseShares: () => void;
  showSendEmailNotificationOption: boolean;
  maxExpiration: Timespan;
  maxShareSize: number;
}) => {
  const modals = useModals();
  const t = useTranslate();

  const [showAdvanced, setShowAdvanced] = useState(false);

  const form = useForm({
    initialValues: {
      name: "",
      description: "",
      maxShareSize: Math.min(1073741824, maxShareSize),
      maxUseCount: 10,
      sendEmailNotification: false,
      expiration_num: 14,
      expiration_unit: "-days",
      viewerEmails: [] as string[],
    },
    validate: yupResolver(
      yup.object().shape({
        name: yup.string().required(t("common.error.field-required")),
        maxUseCount: yup
          .number()
          .typeError(t("common.error.invalid-number"))
          .min(1, t("common.error.number-too-small", { min: 1 }))
          .max(1000, t("common.error.number-too-large", { max: 1000 }))
          .required(t("common.error.field-required")),
      }),
    ),
  });

  const onSubmit = form.onSubmit(async (values) => {
    const expirationDate = dayjs().add(
      form.values.expiration_num,
      form.values.expiration_unit.replace("-", "") as ManipulateType,
    );
    if (
      maxExpiration.value != 0 &&
      expirationDate.isAfter(
        dayjs().add(maxExpiration.value, maxExpiration.unit as ManipulateType),
      )
    ) {
      form.setFieldError(
        "expiration_num",
        t("upload.modal.expires.error.too-long", {
          max: dayjs
            .duration(maxExpiration.value, maxExpiration.unit as ManipulateType)
            .humanize(),
        }),
      );
      return;
    }

    shareService
      .createReverseShare(
        values.expiration_num + values.expiration_unit,
        values.maxShareSize,
        values.maxUseCount,
        values.sendEmailNotification,
        true,
        false,
        values.name,
        values.description || undefined,
        values.viewerEmails,
      )
      .then(({ link }) => {
        modals.closeAll();
        showCompletedReverseShareModal(modals, link, getReverseShares);
      })
      .catch(toast.axiosError);
  });

  return (
    <Group>
      <form onSubmit={onSubmit}>
        <Stack align="stretch">
          <TextInput
            variant="filled"
            label={t("account.reverseShares.modal.name.label")}
            placeholder={t("account.reverseShares.modal.name.placeholder")}
            {...form.getInputProps("name")}
          />
          <Textarea
            variant="filled"
            label={t("account.reverseShares.modal.description.label")}
            placeholder={t(
              "account.reverseShares.modal.description.placeholder",
            )}
            autosize
            minRows={2}
            maxRows={4}
            {...form.getInputProps("description")}
          />
          <div>
            <Grid align={form.errors.expiration_num ? "center" : "flex-end"}>
              <Grid.Col span={6}>
                <NumberInput
                  min={1}
                  max={99999}
                  decimalScale={0}
                  variant="filled"
                  label={t("account.reverseShares.modal.expiration.label")}
                  {...form.getInputProps("expiration_num")}
                />
              </Grid.Col>
              <Grid.Col span={6}>
                <Select
                  {...form.getInputProps("expiration_unit")}
                  data={[
                    // Set the label to singular if the number is 1, else plural
                    {
                      value: "-minutes",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.minute-singular")
                          : t("upload.modal.expires.minute-plural"),
                    },
                    {
                      value: "-hours",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.hour-singular")
                          : t("upload.modal.expires.hour-plural"),
                    },
                    {
                      value: "-days",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.day-singular")
                          : t("upload.modal.expires.day-plural"),
                    },
                    {
                      value: "-weeks",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.week-singular")
                          : t("upload.modal.expires.week-plural"),
                    },
                    {
                      value: "-months",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.month-singular")
                          : t("upload.modal.expires.month-plural"),
                    },
                    {
                      value: "-years",
                      label:
                        form.values.expiration_num == 1
                          ? t("upload.modal.expires.year-singular")
                          : t("upload.modal.expires.year-plural"),
                    },
                  ]}
                />
              </Grid.Col>
            </Grid>
            <Text mt="sm" fs="italic" size="xs" c="dimmed">
              {getExpirationPreview(
                {
                  expiresOn: t("account.reverseShare.expires-on"),
                },
                form,
              )}
            </Text>
          </div>
          <FileSizeInput
            label={t("account.reverseShares.modal.max-size.label")}
            value={form.values.maxShareSize}
            onChange={(number) => form.setFieldValue("maxShareSize", number)}
          />
          <NumberInput
            min={1}
            max={1000}
            decimalScale={0}
            variant="filled"
            label={t("account.reverseShares.modal.max-use.label")}
            description={t("account.reverseShares.modal.max-use.description")}
            {...form.getInputProps("maxUseCount")}
          />
          {showSendEmailNotificationOption && (
            <Switch
              mt="xs"
              labelPosition="left"
              label={t("account.reverseShares.modal.send-email")}
              description={t(
                "account.reverseShares.modal.send-email.description",
              )}
              {...form.getInputProps("sendEmailNotification", {
                type: "checkbox",
              })}
            />
          )}
          <Checkbox
            mt="xs"
            label={t("account.reverseShares.modal.show-advanced")}
            checked={showAdvanced}
            onChange={(event) =>
              setShowAdvanced(event.currentTarget.checked)
            }
          />
          {showAdvanced && (
            <TagsInput
              variant="filled"
              label={t("account.reverseShares.modal.viewer-emails.label")}
              placeholder={t(
                "account.reverseShares.modal.viewer-emails.placeholder",
              )}
              description={t(
                "account.reverseShares.modal.viewer-emails.description",
              )}
              {...form.getInputProps("viewerEmails")}
            />
          )}
          <Button mt="md" type="submit">
            <FormattedMessage id="common.button.create" />
          </Button>
        </Stack>
      </form>
    </Group>
  );
};

export default showCreateReverseShareModal;
